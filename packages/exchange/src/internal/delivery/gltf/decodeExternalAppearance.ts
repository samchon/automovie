import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
  IAutoMovieTextureReference,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { AutoMovieIngestJoints } from "../../../motion/AutoMovieIngestJoints";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import { readAccessor } from "../../gltf/accessor/readAccessor";
import { decodeDataUri } from "../../gltf/container/decodeDataUri";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { readJointMappings } from "../../gltf/mapping/readJointMappings";
import { readGltfStructure } from "../../gltf/readGltfStructure";
import { readGltfNodes } from "../../gltf/scene/readGltfNodes";
import { splitNodeMatrix } from "../../gltf/scene/splitNodeMatrix";
import { turnVrm0Model } from "../../gltf/scene/turnVrm0Model";
import { admitSkinSets } from "../../gltf/skin/admitSkinSets";
import { readGltfSkins } from "../../gltf/skin/readGltfSkins";
import type { IExportAppearance } from "../admission/IExportAppearance";
import { exportError } from "../admission/exportError";
import { invertMatrix4 } from "./invertMatrix4";

const IDENTITY: number[] = [
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
];

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Decode an external glTF or GLB appearance into exportable parts, materials,
 * images and skin rig bindings so the exporter plans from the resolved bytes
 * rather than leaving imported appearances out.
 *
 * Returns `null` when the bytes cannot be parsed as glTF 2.0 or yield no
 * drawable geometry, leaving the caller to report the missing appearance
 * without substituting the measurement proxy.
 */
export function decodeExternalAppearance(
  model: IAutoMovieModel,
  assetId: string,
  bytes: Uint8Array<ArrayBuffer>,
  resolveCompanion: (uri: string) => Uint8Array<ArrayBuffer> | null,
  errors: IAutoMovieExportError[],
  modelPath: string,
): IExportAppearance | null {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  let structure: IGltfStructure;
  try {
    structure = readGltfStructure(
      readGltfContainer(bytes, findings),
      findings,
      resolveCompanion,
    );
  } catch (cause) {
    errors.push(
      exportError(
        "resource",
        modelPath,
        assetId,
        "A readable glTF 2.0 asset",
        cause instanceof Error
          ? cause.message
          : "The external appearance bytes could not be decoded.",
        "Supply a valid glTF or GLB asset.",
      ),
    );
    return null;
  }

  const declared: IAutoMovieGltfInspection.INode[] = readGltfNodes(
    structure.nodes,
    structure.parentByIndex,
    findings,
  );
  const skins: IAutoMovieGltfInspection.ISkin[] = readGltfSkins(
    structure,
    findings,
  );
  const mappings: IAutoMovieGltfInspection.IMapping[] = readJointMappings(
    structure,
    findings,
  );
  const { nodes } = turnVrm0Model(
    structure.document,
    { nodes: declared, takes: [] },
    findings,
  );

  const imageBytes: Map<
    string,
    { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
  > = decodeImages(structure, resolveCompanion, findings);
  const materials: Map<string, IAutoMovieMaterial> = decodeMaterials(structure);

  // Compute model-space world matrices for all reachable nodes.
  const childrenByIndex: number[][] = nodes.map((): number[] => []);
  for (let i: number = 0; i < structure.parentByIndex.length; ++i) {
    const parent: number | undefined = structure.parentByIndex[i];
    if (parent !== undefined) childrenByIndex[parent]!.push(i);
  }
  const activeRoots: number[] = selectSceneRoots(structure);
  const worldMatrices: Map<number, number[]> = new Map();
  function walk(nodeIndex: number, parentMatrix: number[]): void {
    if (worldMatrices.has(nodeIndex)) return;
    const node: IAutoMovieGltfInspection.INode | undefined = nodes[nodeIndex];
    if (!node) return;
    const local: number[] =
      node.matrix ??
      AutoMovieGeometryMatrix4.compose(
        node.transform.translation,
        node.transform.rotation,
        node.transform.scale,
      );
    const world: number[] = AutoMovieGeometryMatrix4.multiply(
      parentMatrix,
      local,
    );
    worldMatrices.set(nodeIndex, world);
    for (const child of childrenByIndex[nodeIndex] ?? []) walk(child, world);
  }
  for (const root of activeRoots) walk(root, IDENTITY);

  // Resolve joint-node -> rig-link mapping and rig rest world matrices.
  const {
    externalRig,
    nodeToLink,
    rigWorldMatrices,
  }: IResolvedExternalRig = resolveExternalRig(
    model,
    nodes,
    skins,
    mappings,
    structure.parentByIndex,
    worldMatrices,
  );

  const parts: IAutoMovieModelPart[] = [];
  let partCounter: number = 0;

  for (const [nodeIndex, world] of worldMatrices) {
    const rawNode: Record<string, unknown> = structure.nodes[
      nodeIndex
    ] as Record<string, unknown>;
    if (typeof rawNode.mesh !== "number") continue;
    const rawMesh: Record<string, unknown> | undefined = structure.meshes[
      rawNode.mesh
    ] as Record<string, unknown> | undefined;
    if (!rawMesh || !Array.isArray(rawMesh.primitives)) continue;
    const nodeName: string = nodes[nodeIndex]!.name ?? `node_${nodeIndex}`;
    const targetNames: readonly string[] = readTargetNames(rawMesh);
    const skinIndex: number | undefined =
      typeof rawNode.skin === "number" ? rawNode.skin : undefined;
    const rawSkin: Record<string, unknown> | undefined =
      skinIndex !== undefined
        ? (structure.skins[skinIndex] as Record<string, unknown> | undefined)
        : undefined;
    const gltfSkin: IAutoMovieGltfInspection.ISkin | undefined =
      skinIndex !== undefined ? skins[skinIndex] : undefined;

    for (
      let primitiveIndex: number = 0;
      primitiveIndex < rawMesh.primitives.length;
      ++primitiveIndex
    ) {
      const primitive: unknown = rawMesh.primitives[primitiveIndex];
      if (typeof primitive !== "object" || primitive === null) continue;
      const record: Record<string, unknown> = primitive as Record<
        string,
        unknown
      >;
      const mode: number =
        typeof record.mode === "number" ? record.mode : 4;
      if (mode !== 4 && mode !== 5 && mode !== 6) {
        findings.push({
          path: `meshes[${rawNode.mesh}].primitives[${primitiveIndex}].mode`,
          reason: `Primitive mode ${mode} is not a triangle mesh and was left out.`,
        });
        continue;
      }
      const attributes: Record<string, unknown> | undefined =
        typeof record.attributes === "object" && record.attributes !== null
          ? (record.attributes as Record<string, unknown>)
          : undefined;
      if (!attributes || typeof attributes.POSITION !== "number") continue;

      const posRaw: Float64Array = readAccessor(
        structure.source,
        attributes.POSITION,
      );
      const vertexCount: number = posRaw.length / 3;
      if (vertexCount === 0) continue;

      let positions: Float32Array = Float32Array.from(posRaw);
      let normals: Float32Array | null =
        typeof attributes.NORMAL === "number"
          ? Float32Array.from(readAccessor(structure.source, attributes.NORMAL))
          : null;
      const uvs: Float32Array | null =
        typeof attributes.TEXCOORD_0 === "number"
          ? Float32Array.from(
              readAccessor(structure.source, attributes.TEXCOORD_0),
            )
          : null;
      const moreUvs: Float32Array[] = [];
      for (let set: number = 1; set <= 3; ++set) {
        const attr: unknown = attributes[`TEXCOORD_${set}`];
        if (typeof attr === "number")
          moreUvs.push(Float32Array.from(readAccessor(structure.source, attr)));
      }
      const colors: Float32Array | undefined = readVertexColors(
        structure,
        attributes.COLOR_0,
        vertexCount,
      );
      const indices: Uint32Array | null = readTriangleIndices(
        structure,
        record.indices,
        vertexCount,
        mode,
      );
      let targets: IAutoMovieMeshMorphTarget[] | undefined =
        readMorphTargets(structure, record.targets, targetNames);

      let meshSkin: IAutoMovieMeshSkin | null = null;
      let transform: IAutoMovieTransform | null = null;
      let attachedBone: string | null = null;

      if (rawSkin && gltfSkin && gltfSkin.joints.length > 0) {
        const decodedSkin = decodePrimitiveSkin(
          structure,
          attributes,
          rawSkin,
          gltfSkin,
          world,
          worldMatrices,
          nodeToLink,
          rigWorldMatrices,
          positions,
          normals,
          targets,
          vertexCount,
          findings,
        );
        if (decodedSkin) {
          meshSkin = decodedSkin.skin;
          positions = decodedSkin.positions;
          normals = decodedSkin.normals;
          targets = decodedSkin.targets;
          transform = null;
        }
      }

      if (meshSkin === null) {
        // Rigid mesh: attach to nearest mapped ancestor link if present, else model root.
        const carrier: { link: string; local: number[] } | null =
          findCarrierLink(
            nodeIndex,
            structure.parentByIndex,
            nodeToLink,
            world,
            rigWorldMatrices,
          );
        if (carrier) {
          attachedBone = carrier.link;
          const split = splitNodeMatrix(carrier.local);
          if (split.exact) {
            transform = split.transform;
          } else {
            const baked = bakeMatrix(
              positions,
              normals,
              targets,
              carrier.local,
            );
            positions = baked.positions;
            normals = baked.normals;
            targets = baked.targets;
            transform = null;
          }
        } else {
          const split = splitNodeMatrix(world);
          if (split.exact) {
            transform = split.transform;
          } else {
            const baked = bakeMatrix(positions, normals, targets, world);
            positions = baked.positions;
            normals = baked.normals;
            targets = baked.targets;
            transform = null;
          }
        }
      }

      const mesh: IAutoMovieMesh = {
        positions,
        normals,
        uvs,
        ...(moreUvs.length > 0 ? { moreUvs } : {}),
        ...(colors ? { colors } : {}),
        indices,
        skin: meshSkin,
        ...(targets && targets.length > 0 ? { targets } : {}),
      };
      const materialId: string | null =
        typeof record.material === "number" &&
        materials.has(`__ext_mat_${record.material}`)
          ? `__ext_mat_${record.material}`
          : null;
      const partId: string =
        rawMesh.primitives.length === 1
          ? `${nodeName}_${partCounter++}`
          : `${nodeName}_${primitiveIndex}_${partCounter++}`;
      parts.push({
        id: partId,
        name: nodeName,
        geometry: { type: "mesh", mesh },
        material: materialId,
        attachedBone,
        transform,
      });
    }
  }

  for (const finding of findings) {
    errors.push(
      exportError(
        "binding",
        `${modelPath}.${finding.path}`,
        assetId,
        "A conformant glTF 2.0 external appearance",
        finding.reason,
        "Repair the external glTF asset if this affects output fidelity.",
      ),
    );
  }

  if (parts.length === 0) return null;

  return {
    selectedParts: parts,
    materials,
    images: new Map(),
    imageBytes,
    ...(externalRig ? { externalRig } : {}),
  };
}

interface IResolvedExternalRig {
  readonly externalRig: IAutoMovieSkinRig | null;
  readonly nodeToLink: ReadonlyMap<number, string>;
  readonly rigWorldMatrices: ReadonlyMap<string, number[]>;
}

function resolveExternalRig(
  model: IAutoMovieModel,
  nodes: readonly IAutoMovieGltfInspection.INode[],
  skins: readonly IAutoMovieGltfInspection.ISkin[],
  mappings: readonly IAutoMovieGltfInspection.IMapping[],
  parentByIndex: readonly (number | undefined)[],
  worldMatrices: ReadonlyMap<number, number[]>,
): IResolvedExternalRig {
  const nodeToLink: Map<number, string> = new Map();
  const rigWorldMatrices: Map<string, number[]> = new Map();

  if (model.rig) {
    const linkIds: string[] = model.rig.rig.links.map(({ id }) => id);
    const linkSet: ReadonlySet<string> = new Set(linkIds);
    // 1. Declared mappings (VRM humanoid or skeleton vocabulary).
    for (const mapping of mappings)
      for (const { joint, node } of mapping.entries)
        if (linkSet.has(joint) && !nodeToLink.has(node))
          nodeToLink.set(node, joint);
    // 2. Exact node name match (any body: human, horse, excavator, etc.).
    for (const node of nodes)
      if (
        node.name !== null &&
        linkSet.has(node.name) &&
        !nodeToLink.has(node.index)
      )
        nodeToLink.set(node.index, node.name);
    // 3. Common alias resolver fallback.
    const resolve = AutoMovieIngestJoints.resolver(linkIds);
    for (const node of nodes) {
      if (node.name === null || nodeToLink.has(node.index)) continue;
      const slot: string | undefined = resolve(node.name);
      if (slot !== undefined) nodeToLink.set(node.index, slot);
    }
    const { linkBones, prepareRigPoser } = AutoMovieGeometryRigPoseOperations;
    const { rig, rest } = prepareRigPoser(model.rig);
    for (const { bone, worldPosition, worldRotation } of linkBones(
      rig,
      rest.frames,
    )) {
      rigWorldMatrices.set(
        bone,
        AutoMovieGeometryMatrix4.compose(worldPosition, worldRotation, {
          x: 1,
          y: 1,
          z: 1,
        }),
      );
    }
    return { externalRig: null, nodeToLink, rigWorldMatrices };
  }

  // No authored model.rig: build one from the glTF skins if present.
  const jointNodes: Set<number> = new Set();
  for (const skin of skins)
    for (const joint of skin.joints) {
      let current: number | undefined = joint;
      while (current !== undefined && !jointNodes.has(current)) {
        jointNodes.add(current);
        current = parentByIndex[current];
      }
    }
  if (jointNodes.size === 0)
    return { externalRig: null, nodeToLink, rigWorldMatrices };

  // Assign unique link names to skeleton nodes in topological (parent-before-child) order.
  const ordered: number[] = [];
  const visited: Set<number> = new Set();
  function visit(index: number): void {
    if (visited.has(index) || !jointNodes.has(index)) return;
    visited.add(index);
    const parent: number | undefined = parentByIndex[index];
    if (parent !== undefined && jointNodes.has(parent)) visit(parent);
    ordered.push(index);
  }
  for (const index of jointNodes) visit(index);

  const usedNames: Set<string> = new Set();
  const rigidWorld: Map<number, IAutoMovieRigidTransform> = new Map();
  for (const index of ordered) {
    const node: IAutoMovieGltfInspection.INode = nodes[index]!;
    let id: string =
      node.name !== null && node.name.length > 0 && !usedNames.has(node.name)
        ? node.name
        : node.id;
    while (usedNames.has(id)) id = `${id}_${index}`;
    usedNames.add(id);
    nodeToLink.set(index, id);

    const mat: readonly number[] = worldMatrices.get(index) ?? IDENTITY;
    const { transform } = splitNodeMatrix(mat);
    const rigid: IAutoMovieRigidTransform = {
      position: transform.translation,
      rotation: transform.rotation,
    };
    rigidWorld.set(index, rigid);
    rigWorldMatrices.set(
      id,
      AutoMovieGeometryMatrix4.compose(rigid.position, rigid.rotation, {
        x: 1,
        y: 1,
        z: 1,
      }),
    );
  }

  const roots: number[] = ordered.filter(
    (index): boolean =>
      parentByIndex[index] === undefined ||
      !jointNodes.has(parentByIndex[index]!),
  );
  const links: IAutoMovieRigLink[] = [];
  const joints: IAutoMovieRigJoint[] = [];
  let rootTransform: IAutoMovieRigidTransform = STILL;

  if (roots.length === 1) {
    const rootIndex: number = roots[0]!;
    rootTransform = rigidWorld.get(rootIndex)!;
    for (const index of ordered) {
      const id: string = nodeToLink.get(index)!;
      links.push({ id, mass: null, solids: [] });
      if (index === rootIndex) continue;
      const parentIndex: number = parentByIndex[index]!;
      const parentId: string = nodeToLink.get(parentIndex)!;
      const frame: IAutoMovieRigidTransform =
        AutoMovieGeometryRigidTransform.prepareRelative(
          rigidWorld.get(parentIndex)!,
        )(rigidWorld.get(index)!);
      joints.push({
        id,
        parent: parentId,
        child: id,
        frame,
        motion: { type: "axes", axes: [] },
      });
    }
  } else {
    const syntheticRoot: string = "__ext_root";
    links.push({ id: syntheticRoot, mass: null, solids: [] });
    for (const index of ordered) {
      const id: string = nodeToLink.get(index)!;
      links.push({ id, mass: null, solids: [] });
      const parentIndex: number | undefined = parentByIndex[index];
      const hasParent: boolean =
        parentIndex !== undefined && jointNodes.has(parentIndex);
      const parentId: string = hasParent
        ? nodeToLink.get(parentIndex!)!
        : syntheticRoot;
      const frame: IAutoMovieRigidTransform = hasParent
        ? AutoMovieGeometryRigidTransform.prepareRelative(
            rigidWorld.get(parentIndex!)!,
          )(rigidWorld.get(index)!)
        : rigidWorld.get(index)!;
      joints.push({
        id,
        parent: parentId,
        child: id,
        frame,
        motion: { type: "axes", axes: [] },
      });
    }
  }

  const externalRig: IAutoMovieSkinRig = {
    root: rootTransform,
    rig: {
      type: "rig",
      id: `${model.id}:external`,
      links,
      joints,
    },
  };
  return { externalRig, nodeToLink, rigWorldMatrices };
}

function decodePrimitiveSkin(
  structure: IGltfStructure,
  attributes: Record<string, unknown>,
  rawSkin: Record<string, unknown>,
  gltfSkin: IAutoMovieGltfInspection.ISkin,
  meshWorld: number[],
  worldMatrices: ReadonlyMap<number, number[]>,
  nodeToLink: ReadonlyMap<number, string>,
  rigWorldMatrices: ReadonlyMap<string, number[]>,
  positions: Float32Array,
  normals: Float32Array | null,
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
  vertexCount: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): {
  readonly skin: IAutoMovieMeshSkin;
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly targets: IAutoMovieMeshMorphTarget[] | undefined;
} | null {
  let sets;
  try {
    sets = admitSkinSets(attributes, structure.source.accessors, "primitive");
  } catch {
    return null;
  }
  if (sets.length === 0) return null;

  const skinJoints: number[] = Array.isArray(rawSkin.joints)
    ? (rawSkin.joints as number[])
    : gltfSkin.joints;
  const ibmsRaw: Float64Array | null =
    typeof rawSkin.inverseBindMatrices === "number"
      ? readAccessor(structure.source, rawSkin.inverseBindMatrices)
      : null;

  // Map glTF skin slot -> compact palette index into target rig links.
  const palette: string[] = [];
  const paletteIndexByLink: Map<string, number> = new Map();
  const slotToPalette: number[] = new Array<number>(skinJoints.length).fill(-1);
  const slotRestTransform: (readonly number[] | null)[] = new Array<
    readonly number[] | null
  >(skinJoints.length).fill(null);

  for (let slot: number = 0; slot < skinJoints.length; ++slot) {
    const nodeIndex: number = skinJoints[slot]!;
    const linkId: string | undefined = nodeToLink.get(nodeIndex);
    if (linkId === undefined) continue;
    let pIndex: number | undefined = paletteIndexByLink.get(linkId);
    if (pIndex === undefined) {
      pIndex = palette.length;
      palette.push(linkId);
      paletteIndexByLink.set(linkId, pIndex);
    }
    slotToPalette[slot] = pIndex;
    const rigRest: number[] | undefined = rigWorldMatrices.get(linkId);
    if (rigRest) {
      let ibm: number[];
      if (ibmsRaw && (slot + 1) * 16 <= ibmsRaw.length) {
        ibm = Array.from(ibmsRaw.subarray(slot * 16, slot * 16 + 16));
      } else {
        const jWorld: number[] = worldMatrices.get(nodeIndex) ?? IDENTITY;
        ibm = invertMatrix4(jWorld) ?? IDENTITY;
      }
      // R_j * IBM_j maps mesh-space bind vertices into the target rig's rest pose.
      slotRestTransform[slot] = AutoMovieGeometryMatrix4.multiply(rigRest, ibm);
    }
  }
  if (palette.length === 0) {
    findings.push({
      path: "skin",
      reason:
        "No joint of the external skin matched the target rig; the surface was read rigidly.",
    });
    return null;
  }

  const influencesPerVertex: number = sets.length * 4;
  const rawSets = sets.map(({ joints, weights }) => ({
    joints: readAccessor(structure.source, joints),
    weights: readAccessor(structure.source, weights),
  }));

  const boneIndices: Uint16Array = new Uint16Array(
    vertexCount * influencesPerVertex,
  );
  const outWeights: Float32Array = new Float32Array(
    vertexCount * influencesPerVertex,
  );
  const outPositions: Float32Array = new Float32Array(positions.length);
  const outNormals: Float32Array | null = normals
    ? new Float32Array(normals.length)
    : null;
  const outTargets:
    | {
        readonly name: string;
        readonly positions: Float32Array;
        readonly normals: Float32Array | null;
      }[]
    | undefined =
    targets && targets.length > 0
      ? targets.map((target) => ({
          name: target.name,
          positions: new Float32Array(target.positions.length),
          normals: target.normals
            ? new Float32Array(target.normals.length)
            : null,
        }))
      : undefined;
  const worldNormalMatrix: readonly number[] | null = inverseTranspose3x3(
    meshWorld[0]!,
    meshWorld[1]!,
    meshWorld[2]!,
    meshWorld[4]!,
    meshWorld[5]!,
    meshWorld[6]!,
    meshWorld[8]!,
    meshWorld[9]!,
    meshWorld[10]!,
  );

  for (let v: number = 0; v < vertexCount; ++v) {
    const base: number = v * influencesPerVertex;
    let sum: number = 0;
    // Blended rest-pose matrix M_v = Σ w_k * (R_k * IBM_k)
    let m0: number = 0,
      m1: number = 0,
      m2: number = 0;
    let m4: number = 0,
      m5: number = 0,
      m6: number = 0;
    let m8: number = 0,
      m9: number = 0,
      m10: number = 0;
    let m12: number = 0,
      m13: number = 0,
      m14: number = 0;

    let slotCursor: number = 0;
    for (const set of rawSets) {
      for (let k: number = 0; k < 4; ++k) {
        const w: number = set.weights[v * 4 + k]!;
        const s: number = Math.round(set.joints[v * 4 + k]!);
        const mapped: number =
          s >= 0 && s < slotToPalette.length ? slotToPalette[s]! : -1;
        if (w > 0 && mapped >= 0) {
          boneIndices[base + slotCursor] = mapped;
          outWeights[base + slotCursor] = w;
          sum += w;
          const t: readonly number[] | null = slotRestTransform[s] ?? null;
          if (t) {
            m0 += w * t[0]!;
            m1 += w * t[1]!;
            m2 += w * t[2]!;
            m4 += w * t[4]!;
            m5 += w * t[5]!;
            m6 += w * t[6]!;
            m8 += w * t[8]!;
            m9 += w * t[9]!;
            m10 += w * t[10]!;
            m12 += w * t[12]!;
            m13 += w * t[13]!;
            m14 += w * t[14]!;
          }
        }
        ++slotCursor;
      }
    }

    const px: number = positions[v * 3]!;
    const py: number = positions[v * 3 + 1]!;
    const pz: number = positions[v * 3 + 2]!;
    if (sum > 0) {
      const inv: number = 1 / sum;
      for (let k: number = 0; k < influencesPerVertex; ++k)
        outWeights[base + k] = outWeights[base + k]! * inv;
      m0 *= inv;
      m1 *= inv;
      m2 *= inv;
      m4 *= inv;
      m5 *= inv;
      m6 *= inv;
      m8 *= inv;
      m9 *= inv;
      m10 *= inv;
      m12 *= inv;
      m13 *= inv;
      m14 *= inv;
      outPositions[v * 3] = m0 * px + m4 * py + m8 * pz + m12;
      outPositions[v * 3 + 1] = m1 * px + m5 * py + m9 * pz + m13;
      outPositions[v * 3 + 2] = m2 * px + m6 * py + m10 * pz + m14;
      const normalMatrix: readonly number[] | null = inverseTranspose3x3(
        m0,
        m1,
        m2,
        m4,
        m5,
        m6,
        m8,
        m9,
        m10,
      );
      let baseNormalScale: number = 0;
      if (normals && outNormals) {
        const nx: number = normals[v * 3]!;
        const ny: number = normals[v * 3 + 1]!;
        const nz: number = normals[v * 3 + 2]!;
        const tx: number = normalMatrix
          ? normalMatrix[0]! * nx + normalMatrix[1]! * ny + normalMatrix[2]! * nz
          : m0 * nx + m4 * ny + m8 * nz;
        const ty: number = normalMatrix
          ? normalMatrix[3]! * nx + normalMatrix[4]! * ny + normalMatrix[5]! * nz
          : m1 * nx + m5 * ny + m9 * nz;
        const tz: number = normalMatrix
          ? normalMatrix[6]! * nx + normalMatrix[7]! * ny + normalMatrix[8]! * nz
          : m2 * nx + m6 * ny + m10 * nz;
        const len: number = Math.hypot(tx, ty, tz);
        baseNormalScale = len;
        if (len > 0) {
          outNormals[v * 3] = tx / len;
          outNormals[v * 3 + 1] = ty / len;
          outNormals[v * 3 + 2] = tz / len;
        } else {
          outNormals[v * 3] = nx;
          outNormals[v * 3 + 1] = ny;
          outNormals[v * 3 + 2] = nz;
        }
      }
      if (targets && outTargets) {
        const offset: number = v * 3;
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            dst.positions[offset] = m0 * dx + m4 * dy + m8 * dz;
            dst.positions[offset + 1] = m1 * dx + m5 * dy + m9 * dz;
            dst.positions[offset + 2] = m2 * dx + m6 * dy + m10 * dz;
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            const tnx: number = normalMatrix
              ? normalMatrix[0]! * dnx +
                normalMatrix[1]! * dny +
                normalMatrix[2]! * dnz
              : m0 * dnx + m4 * dny + m8 * dnz;
            const tny: number = normalMatrix
              ? normalMatrix[3]! * dnx +
                normalMatrix[4]! * dny +
                normalMatrix[5]! * dnz
              : m1 * dnx + m5 * dny + m9 * dnz;
            const tnz: number = normalMatrix
              ? normalMatrix[6]! * dnx +
                normalMatrix[7]! * dny +
                normalMatrix[8]! * dnz
              : m2 * dnx + m6 * dny + m10 * dnz;
            dst.normals[offset] = tnx * normalInvScale;
            dst.normals[offset + 1] = tny * normalInvScale;
            dst.normals[offset + 2] = tnz * normalInvScale;
          }
        }
      }
    } else {
      // Unweighted vertex stays at its mesh-world place and attaches to palette[0].
      boneIndices[base] = 0;
      outWeights[base] = 1;
      outPositions[v * 3] =
        meshWorld[0]! * px +
        meshWorld[4]! * py +
        meshWorld[8]! * pz +
        meshWorld[12]!;
      outPositions[v * 3 + 1] =
        meshWorld[1]! * px +
        meshWorld[5]! * py +
        meshWorld[9]! * pz +
        meshWorld[13]!;
      outPositions[v * 3 + 2] =
        meshWorld[2]! * px +
        meshWorld[6]! * py +
        meshWorld[10]! * pz +
        meshWorld[14]!;
      let baseNormalScale: number = 0;
      if (normals && outNormals) {
        const nx: number = normals[v * 3]!;
        const ny: number = normals[v * 3 + 1]!;
        const nz: number = normals[v * 3 + 2]!;
        if (worldNormalMatrix) {
          const tx: number =
            worldNormalMatrix[0]! * nx +
            worldNormalMatrix[1]! * ny +
            worldNormalMatrix[2]! * nz;
          const ty: number =
            worldNormalMatrix[3]! * nx +
            worldNormalMatrix[4]! * ny +
            worldNormalMatrix[5]! * nz;
          const tz: number =
            worldNormalMatrix[6]! * nx +
            worldNormalMatrix[7]! * ny +
            worldNormalMatrix[8]! * nz;
          const len: number = Math.hypot(tx, ty, tz);
          baseNormalScale = len;
          if (len > 0) {
            outNormals[v * 3] = tx / len;
            outNormals[v * 3 + 1] = ty / len;
            outNormals[v * 3 + 2] = tz / len;
          } else {
            outNormals[v * 3] = nx;
            outNormals[v * 3 + 1] = ny;
            outNormals[v * 3 + 2] = nz;
          }
        } else {
          outNormals[v * 3] = nx;
          outNormals[v * 3 + 1] = ny;
          outNormals[v * 3 + 2] = nz;
        }
      }
      if (targets && outTargets) {
        const offset: number = v * 3;
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            dst.positions[offset] =
              meshWorld[0]! * dx + meshWorld[4]! * dy + meshWorld[8]! * dz;
            dst.positions[offset + 1] =
              meshWorld[1]! * dx + meshWorld[5]! * dy + meshWorld[9]! * dz;
            dst.positions[offset + 2] =
              meshWorld[2]! * dx + meshWorld[6]! * dy + meshWorld[10]! * dz;
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            if (worldNormalMatrix) {
              dst.normals[offset] =
                (worldNormalMatrix[0]! * dnx +
                  worldNormalMatrix[1]! * dny +
                  worldNormalMatrix[2]! * dnz) *
                normalInvScale;
              dst.normals[offset + 1] =
                (worldNormalMatrix[3]! * dnx +
                  worldNormalMatrix[4]! * dny +
                  worldNormalMatrix[5]! * dnz) *
                normalInvScale;
              dst.normals[offset + 2] =
                (worldNormalMatrix[6]! * dnx +
                  worldNormalMatrix[7]! * dny +
                  worldNormalMatrix[8]! * dnz) *
                normalInvScale;
            } else {
              dst.normals[offset] = dnx;
              dst.normals[offset + 1] = dny;
              dst.normals[offset + 2] = dnz;
            }
          }
        }
      }
    }
  }

  return {
    skin: {
      ...(influencesPerVertex !== 4 ? { influences: influencesPerVertex } : {}),
      joints: palette,
      boneIndices,
      weights: outWeights,
    },
    positions: outPositions,
    normals: outNormals,
    targets: outTargets,
  };
}

function findCarrierLink(
  nodeIndex: number,
  parentByIndex: readonly (number | undefined)[],
  nodeToLink: ReadonlyMap<number, string>,
  world: number[],
  rigWorldMatrices: ReadonlyMap<string, number[]>,
): { readonly link: string; readonly local: number[] } | null {
  let current: number | undefined = nodeIndex;
  while (current !== undefined) {
    const link: string | undefined = nodeToLink.get(current);
    if (link !== undefined) {
      const rigMat: number[] | undefined = rigWorldMatrices.get(link);
      const inv: number[] | null = rigMat ? invertMatrix4(rigMat) : null;
      if (inv) {
        return {
          link,
          local: AutoMovieGeometryMatrix4.multiply(inv, world),
        };
      }
    }
    current = parentByIndex[current];
  }
  return null;
}

function bakeMatrix(
  positions: Float32Array,
  normals: Float32Array | null,
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
  m: readonly number[],
): {
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly targets: IAutoMovieMeshMorphTarget[] | undefined;
} {
  const outPos: Float32Array = new Float32Array(positions.length);
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    outPos[i] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
    outPos[i + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    outPos[i + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
  }
  const normalMatrix: readonly number[] | null = inverseTranspose3x3(
    m[0]!,
    m[1]!,
    m[2]!,
    m[4]!,
    m[5]!,
    m[6]!,
    m[8]!,
    m[9]!,
    m[10]!,
  );
  let outNorm: Float32Array | null = null;
  let baseNormalScales: Float64Array | null = null;
  if (normals) {
    outNorm = new Float32Array(normals.length);
    baseNormalScales = new Float64Array(normals.length / 3);
    for (let i: number = 0; i < normals.length; i += 3) {
      const x: number = normals[i]!;
      const y: number = normals[i + 1]!;
      const z: number = normals[i + 2]!;
      const tx: number = normalMatrix
        ? normalMatrix[0]! * x + normalMatrix[1]! * y + normalMatrix[2]! * z
        : m[0]! * x + m[4]! * y + m[8]! * z;
      const ty: number = normalMatrix
        ? normalMatrix[3]! * x + normalMatrix[4]! * y + normalMatrix[5]! * z
        : m[1]! * x + m[5]! * y + m[9]! * z;
      const tz: number = normalMatrix
        ? normalMatrix[6]! * x + normalMatrix[7]! * y + normalMatrix[8]! * z
        : m[2]! * x + m[6]! * y + m[10]! * z;
      const len: number = Math.hypot(tx, ty, tz);
      baseNormalScales[i / 3] = len;
      if (len > 0) {
        outNorm[i] = tx / len;
        outNorm[i + 1] = ty / len;
        outNorm[i + 2] = tz / len;
      } else {
        outNorm[i] = x;
        outNorm[i + 1] = y;
        outNorm[i + 2] = z;
      }
    }
  }
  const outTargets: IAutoMovieMeshMorphTarget[] | undefined =
    targets && targets.length > 0
      ? targets.map((target): IAutoMovieMeshMorphTarget => {
          const dstPos: Float32Array = new Float32Array(
            target.positions.length,
          );
          for (let i: number = 0; i < target.positions.length; i += 3) {
            const dx: number = target.positions[i]!;
            const dy: number = target.positions[i + 1]!;
            const dz: number = target.positions[i + 2]!;
            dstPos[i] = m[0]! * dx + m[4]! * dy + m[8]! * dz;
            dstPos[i + 1] = m[1]! * dx + m[5]! * dy + m[9]! * dz;
            dstPos[i + 2] = m[2]! * dx + m[6]! * dy + m[10]! * dz;
          }
          let dstNorm: Float32Array | null = null;
          if (target.normals) {
            dstNorm = new Float32Array(target.normals.length);
            for (let i: number = 0; i < target.normals.length; i += 3) {
              const dnx: number = target.normals[i]!;
              const dny: number = target.normals[i + 1]!;
              const dnz: number = target.normals[i + 2]!;
              const tnx: number = normalMatrix
                ? normalMatrix[0]! * dnx +
                  normalMatrix[1]! * dny +
                  normalMatrix[2]! * dnz
                : m[0]! * dnx + m[4]! * dny + m[8]! * dnz;
              const tny: number = normalMatrix
                ? normalMatrix[3]! * dnx +
                  normalMatrix[4]! * dny +
                  normalMatrix[5]! * dnz
                : m[1]! * dnx + m[5]! * dny + m[9]! * dnz;
              const tnz: number = normalMatrix
                ? normalMatrix[6]! * dnx +
                  normalMatrix[7]! * dny +
                  normalMatrix[8]! * dnz
                : m[2]! * dnx + m[6]! * dny + m[10]! * dnz;
              const scale: number =
                baseNormalScales && baseNormalScales[i / 3]! > 0
                  ? 1 / baseNormalScales[i / 3]!
                  : 1;
              dstNorm[i] = tnx * scale;
              dstNorm[i + 1] = tny * scale;
              dstNorm[i + 2] = tnz * scale;
            }
          }
          return {
            name: target.name,
            positions: dstPos,
            normals: dstNorm,
          };
        })
      : undefined;
  return { positions: outPos, normals: outNorm, targets: outTargets };
}

/** Row-major inverse-transpose of a column-major 3x3 linear transform, or null if singular. */
function inverseTranspose3x3(
  m0: number,
  m1: number,
  m2: number,
  m4: number,
  m5: number,
  m6: number,
  m8: number,
  m9: number,
  m10: number,
): readonly number[] | null {
  const c00: number = m5 * m10 - m6 * m9;
  const c01: number = m2 * m9 - m1 * m10;
  const c02: number = m1 * m6 - m2 * m5;
  const c10: number = m6 * m8 - m4 * m10;
  const c11: number = m0 * m10 - m2 * m8;
  const c12: number = m2 * m4 - m0 * m6;
  const c20: number = m4 * m9 - m5 * m8;
  const c21: number = m1 * m8 - m0 * m9;
  const c22: number = m0 * m5 - m1 * m4;
  const det: number = m0 * c00 + m4 * c01 + m8 * c02;
  if (!(Math.abs(det) > 0) || !Number.isFinite(det)) return null;
  const inv: number = 1 / det;
  return [
    c00 * inv,
    c01 * inv,
    c02 * inv,
    c10 * inv,
    c11 * inv,
    c12 * inv,
    c20 * inv,
    c21 * inv,
    c22 * inv,
  ];
}

function selectSceneRoots(structure: IGltfStructure): number[] {
  const scenes: unknown = structure.document.scenes;
  if (Array.isArray(scenes) && scenes.length > 0) {
    const index: number =
      typeof structure.document.scene === "number" &&
      structure.document.scene >= 0 &&
      structure.document.scene < scenes.length
        ? structure.document.scene
        : 0;
    const scene: unknown = scenes[index];
    if (
      typeof scene === "object" &&
      scene !== null &&
      Array.isArray((scene as Record<string, unknown>).nodes)
    ) {
      return ((scene as Record<string, unknown>).nodes as unknown[]).filter(
        (n): n is number =>
          typeof n === "number" &&
          Number.isInteger(n) &&
          n >= 0 &&
          n < structure.nodes.length,
      );
    }
  }
  const roots: number[] = [];
  for (let i: number = 0; i < structure.nodes.length; ++i)
    if (structure.parentByIndex[i] === undefined) roots.push(i);
  return roots;
}

function readTargetNames(rawMesh: Record<string, unknown>): readonly string[] {
  const extras: unknown = rawMesh.extras;
  if (
    typeof extras === "object" &&
    extras !== null &&
    Array.isArray((extras as Record<string, unknown>).targetNames)
  ) {
    return (
      (extras as Record<string, unknown>).targetNames as unknown[]
    ).map((name, i): string =>
      typeof name === "string" && name.length > 0 ? name : `target_${i}`,
    );
  }
  return [];
}

function readVertexColors(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
): Float32Array | undefined {
  if (typeof accessor !== "number") return undefined;
  const raw: Float64Array = readAccessor(structure.source, accessor);
  const stride: number = raw.length / vertexCount;
  if (stride !== 3 && stride !== 4) return undefined;
  const rgb: Float32Array = new Float32Array(vertexCount * 3);
  for (let i: number = 0; i < vertexCount; ++i) {
    rgb[i * 3] = Math.min(1, Math.max(0, raw[i * stride]!));
    rgb[i * 3 + 1] = Math.min(1, Math.max(0, raw[i * stride + 1]!));
    rgb[i * 3 + 2] = Math.min(1, Math.max(0, raw[i * stride + 2]!));
  }
  return rgb;
}

function readTriangleIndices(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
  mode: number,
): Uint32Array | null {
  if (mode === 4) {
    if (typeof accessor !== "number") return null;
    const raw: Float64Array = readAccessor(structure.source, accessor);
    const out: Uint32Array = new Uint32Array(raw.length);
    for (let i: number = 0; i < raw.length; ++i) out[i] = raw[i]!;
    return out;
  }
  const source: Uint32Array =
    typeof accessor === "number"
      ? Uint32Array.from(readAccessor(structure.source, accessor))
      : Uint32Array.from({ length: vertexCount }, (_, i) => i);
  if (source.length < 3) return new Uint32Array(0);
  const triangles: number[] = [];
  if (mode === 5) {
    for (let i: number = 0; i + 2 < source.length; ++i) {
      if (i % 2 === 0)
        triangles.push(source[i]!, source[i + 1]!, source[i + 2]!);
      else triangles.push(source[i + 1]!, source[i]!, source[i + 2]!);
    }
  } else if (mode === 6) {
    for (let i: number = 1; i + 1 < source.length; ++i)
      triangles.push(source[0]!, source[i]!, source[i + 1]!);
  }
  return Uint32Array.from(triangles);
}

function readMorphTargets(
  structure: IGltfStructure,
  rawTargets: unknown,
  targetNames: readonly string[],
): IAutoMovieMeshMorphTarget[] | undefined {
  if (!Array.isArray(rawTargets) || rawTargets.length === 0) return undefined;
  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (let i: number = 0; i < rawTargets.length; ++i) {
    const entry: unknown = rawTargets[i];
    if (typeof entry !== "object" || entry === null) continue;
    const attrs: Record<string, unknown> = entry as Record<string, unknown>;
    if (typeof attrs.POSITION !== "number") continue;
    const positions: Float32Array = Float32Array.from(
      readAccessor(structure.source, attrs.POSITION),
    );
    const normals: Float32Array | null =
      typeof attrs.NORMAL === "number"
        ? Float32Array.from(readAccessor(structure.source, attrs.NORMAL))
        : null;
    targets.push({
      name: targetNames[i] ?? `target_${i}`,
      positions,
      normals,
    });
  }
  return targets.length > 0 ? targets : undefined;
}

function decodeImages(
  structure: IGltfStructure,
  resolveCompanion: (uri: string) => Uint8Array<ArrayBuffer> | null,
  findings: IAutoMovieGltfInspection.IFinding[],
): Map<
  string,
  { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
> {
  const result: Map<
    string,
    { readonly mimeType: string; readonly bytes: Uint8Array<ArrayBuffer> }
  > = new Map();
  const images: unknown = structure.document.images;
  if (!Array.isArray(images)) return result;
  for (let i: number = 0; i < images.length; ++i) {
    const entry: unknown = images[i];
    if (typeof entry !== "object" || entry === null) continue;
    const image: Record<string, unknown> = entry as Record<string, unknown>;
    let raw: Uint8Array | null = null;
    if (typeof image.bufferView === "number") {
      const view: Record<string, unknown> | null | undefined =
        structure.source.bufferViews[image.bufferView] as
          | Record<string, unknown>
          | null
          | undefined;
      if (view && typeof view.buffer === "number") {
        const payload: Uint8Array | null | undefined =
          structure.source.payloads[view.buffer];
        if (payload) {
          const offset: number =
            typeof view.byteOffset === "number" ? view.byteOffset : 0;
          const length: number =
            typeof view.byteLength === "number"
              ? view.byteLength
              : payload.byteLength - offset;
          raw = payload.subarray(offset, offset + length);
        }
      }
    } else if (typeof image.uri === "string") {
      raw = image.uri.startsWith("data:")
        ? decodeDataUri(image.uri, `images[${i}].uri`, findings)
        : resolveCompanion(image.uri);
    }
    if (!raw || raw.byteLength === 0) continue;
    const owned: Uint8Array<ArrayBuffer> = new Uint8Array(raw);
    const facts =
      AutoMovieGeometryModelValidationOperations.readImageFacts(owned);
    const mimeType: string =
      facts?.mediaType ??
      (typeof image.mimeType === "string"
        ? image.mimeType
        : "application/octet-stream");
    result.set(`__ext_img_${i}`, { mimeType, bytes: owned });
  }
  return result;
}

function decodeMaterials(
  structure: IGltfStructure,
): Map<string, IAutoMovieMaterial> {
  const result: Map<string, IAutoMovieMaterial> = new Map();
  const materials: unknown = structure.document.materials;
  if (!Array.isArray(materials)) return result;
  const textures: readonly Record<string, unknown>[] = Array.isArray(
    structure.document.textures,
  )
    ? (structure.document.textures as Record<string, unknown>[])
    : [];
  const samplers: readonly Record<string, unknown>[] = Array.isArray(
    structure.document.samplers,
  )
    ? (structure.document.samplers as Record<string, unknown>[])
    : [];

  function bindTexture(
    info: unknown,
    colorSpace: "srgb" | "linear",
  ): IAutoMovieTextureReference | null {
    if (typeof info !== "object" || info === null) return null;
    const record: Record<string, unknown> = info as Record<string, unknown>;
    if (typeof record.index !== "number") return null;
    const tex: Record<string, unknown> | undefined = textures[record.index];
    if (!tex || typeof tex.source !== "number") return null;
    let texCoord: number =
      typeof record.texCoord === "number" ? record.texCoord : 0;
    let transform: IAutoMovieTextureReference.ITransform | undefined;
    const ext: unknown =
      typeof record.extensions === "object" && record.extensions !== null
        ? (record.extensions as Record<string, unknown>).KHR_texture_transform
        : undefined;
    if (typeof ext === "object" && ext !== null) {
      const t: Record<string, unknown> = ext as Record<string, unknown>;
      if (typeof t.texCoord === "number") texCoord = t.texCoord;
      const offset = Array.isArray(t.offset) ? (t.offset as number[]) : [0, 0];
      const scale = Array.isArray(t.scale) ? (t.scale as number[]) : [1, 1];
      const rotationRad: number =
        typeof t.rotation === "number" ? t.rotation : 0;
      transform = {
        offset: { x: offset[0] ?? 0, y: offset[1] ?? 0 },
        scale: { x: scale[0] ?? 1, y: scale[1] ?? 1 },
        rotationDeg: (rotationRad * 180) / Math.PI,
      };
    }
    let sampler: IAutoMovieTextureReference.ISampler | undefined;
    if (typeof tex.sampler === "number" && samplers[tex.sampler]) {
      const s: Record<string, unknown> = samplers[tex.sampler]!;
      sampler = {
        wrapS: wrapMode(s.wrapS),
        wrapT: wrapMode(s.wrapT),
        minFilter: minFilterMode(s.minFilter),
        magFilter: s.magFilter === 9728 ? "nearest" : "linear",
      };
    }
    return {
      asset: `__ext_img_${tex.source}`,
      texCoord,
      coordinateSource: "source-uv",
      colorSpace,
      ...(transform ? { transform } : {}),
      ...(sampler ? { sampler } : {}),
    };
  }

  for (let i: number = 0; i < materials.length; ++i) {
    const entry: unknown = materials[i];
    if (typeof entry !== "object" || entry === null) continue;
    const m: Record<string, unknown> = entry as Record<string, unknown>;
    const pbr: Record<string, unknown> =
      typeof m.pbrMetallicRoughness === "object" &&
      m.pbrMetallicRoughness !== null
        ? (m.pbrMetallicRoughness as Record<string, unknown>)
        : {};
    const baseFactor: readonly number[] = Array.isArray(pbr.baseColorFactor)
      ? (pbr.baseColorFactor as number[])
      : [1, 1, 1, 1];
    const emissiveFactor: readonly number[] | null = Array.isArray(
      m.emissiveFactor,
    )
      ? (m.emissiveFactor as number[])
      : null;
    const emissiveTexture = bindTexture(m.emissiveTexture, "srgb");
    const hasEmissive: boolean =
      emissiveTexture !== null ||
      (emissiveFactor !== null &&
        (emissiveFactor[0]! > 0 ||
          emissiveFactor[1]! > 0 ||
          emissiveFactor[2]! > 0));
    const ext: Record<string, unknown> =
      typeof m.extensions === "object" && m.extensions !== null
        ? (m.extensions as Record<string, unknown>)
        : {};
    const normalInfo: Record<string, unknown> | null =
      typeof m.normalTexture === "object" && m.normalTexture !== null
        ? (m.normalTexture as Record<string, unknown>)
        : null;
    const occlusionInfo: Record<string, unknown> | null =
      typeof m.occlusionTexture === "object" && m.occlusionTexture !== null
        ? (m.occlusionTexture as Record<string, unknown>)
        : null;
    const alphaMode =
      m.alphaMode === "MASK"
        ? "mask"
        : m.alphaMode === "BLEND"
          ? "blend"
          : m.alphaMode === "OPAQUE"
            ? "opaque"
            : undefined;

    const material: IAutoMovieMaterial = {
      id: `__ext_mat_${i}`,
      name: typeof m.name === "string" ? m.name : null,
      baseColor: {
        r: clamp01(baseFactor[0] ?? 1),
        g: clamp01(baseFactor[1] ?? 1),
        b: clamp01(baseFactor[2] ?? 1),
        a: clamp01(baseFactor[3] ?? 1),
        hex: null,
      },
      metallic: clamp01(
        typeof pbr.metallicFactor === "number" ? pbr.metallicFactor : 1,
      ),
      roughness: clamp01(
        typeof pbr.roughnessFactor === "number" ? pbr.roughnessFactor : 1,
      ),
      emissive: hasEmissive
        ? {
            r: Math.max(0, emissiveFactor?.[0] ?? 1),
            g: Math.max(0, emissiveFactor?.[1] ?? 1),
            b: Math.max(0, emissiveFactor?.[2] ?? 1),
            a: 1,
            hex: null,
          }
        : null,
      opacity: clamp01(baseFactor[3] ?? 1),
      baseColorTexture: bindTexture(pbr.baseColorTexture, "srgb"),
      ...(pbr.metallicRoughnessTexture !== undefined
        ? {
            metallicRoughnessTexture: bindTexture(
              pbr.metallicRoughnessTexture,
              "linear",
            ),
          }
        : {}),
      ...(normalInfo
        ? {
            normalTexture: bindTexture(normalInfo, "linear"),
            ...(typeof normalInfo.scale === "number"
              ? { normalScale: normalInfo.scale }
              : {}),
          }
        : {}),
      ...(occlusionInfo
        ? {
            occlusionTexture: bindTexture(occlusionInfo, "linear"),
            ...(typeof occlusionInfo.strength === "number"
              ? { occlusionStrength: clamp01(occlusionInfo.strength) }
              : {}),
          }
        : {}),
      ...(emissiveTexture ? { emissiveTexture } : {}),
      ...(typeof m.doubleSided === "boolean"
        ? { doubleSided: m.doubleSided }
        : {}),
      ...(alphaMode ? { alphaMode } : {}),
      ...(typeof m.alphaCutoff === "number"
        ? { alphaCutoff: clamp01(m.alphaCutoff) }
        : {}),
    };

    // Optional PBR material extensions.
    const ior = ext.KHR_materials_ior as Record<string, unknown> | undefined;
    if (ior && typeof ior.ior === "number" && ior.ior >= 1)
      material.ior = ior.ior;
    const clearcoat = ext.KHR_materials_clearcoat as
      | Record<string, unknown>
      | undefined;
    if (clearcoat && typeof clearcoat.clearcoatFactor === "number") {
      material.clearcoat = clamp01(clearcoat.clearcoatFactor);
      if (typeof clearcoat.clearcoatRoughnessFactor === "number")
        material.clearcoatRoughness = clamp01(
          clearcoat.clearcoatRoughnessFactor,
        );
    }
    const transmission = ext.KHR_materials_transmission as
      | Record<string, unknown>
      | undefined;
    if (transmission && typeof transmission.transmissionFactor === "number")
      material.transmission = clamp01(transmission.transmissionFactor);
    const volume = ext.KHR_materials_volume as
      | Record<string, unknown>
      | undefined;
    if (volume) {
      if (typeof volume.thicknessFactor === "number" && volume.thicknessFactor >= 0)
        material.thickness = volume.thicknessFactor;
      if (volume.thicknessTexture !== undefined)
        material.thicknessTexture = bindTexture(volume.thicknessTexture, "linear");
      if (
        typeof volume.attenuationDistance === "number" &&
        volume.attenuationDistance > 0 &&
        Number.isFinite(volume.attenuationDistance)
      ) {
        const ac = Array.isArray(volume.attenuationColor)
          ? (volume.attenuationColor as number[])
          : [1, 1, 1];
        material.volumeAttenuation = {
          color: {
            r: clamp01(ac[0] ?? 1),
            g: clamp01(ac[1] ?? 1),
            b: clamp01(ac[2] ?? 1),
            a: 1,
            hex: null,
          },
          distance: volume.attenuationDistance,
        };
      }
    }
    const sheen = ext.KHR_materials_sheen as Record<string, unknown> | undefined;
    if (sheen && Array.isArray(sheen.sheenColorFactor)) {
      const sc = sheen.sheenColorFactor as number[];
      material.sheen = {
        color: {
          r: clamp01(sc[0] ?? 0),
          g: clamp01(sc[1] ?? 0),
          b: clamp01(sc[2] ?? 0),
          a: 1,
          hex: null,
        },
        roughness: clamp01(
          typeof sheen.sheenRoughnessFactor === "number"
            ? sheen.sheenRoughnessFactor
            : 0,
        ),
      };
    }
    const specular = ext.KHR_materials_specular as
      | Record<string, unknown>
      | undefined;
    if (specular) {
      if (typeof specular.specularFactor === "number")
        material.specularIntensity = clamp01(specular.specularFactor);
      if (specular.specularTexture !== undefined)
        material.specularIntensityTexture = bindTexture(
          specular.specularTexture,
          "linear",
        );
    }
    const anisotropy = ext.KHR_materials_anisotropy as
      | Record<string, unknown>
      | undefined;
    if (anisotropy && typeof anisotropy.anisotropyStrength === "number") {
      material.anisotropy = {
        strength: clamp01(anisotropy.anisotropyStrength),
        rotationDeg:
          typeof anisotropy.anisotropyRotation === "number"
            ? (anisotropy.anisotropyRotation * 180) / Math.PI
            : 0,
        texture: bindTexture(anisotropy.anisotropyTexture, "linear"),
      };
    }

    result.set(material.id, material);
  }
  return result;
}

function wrapMode(
  code: unknown,
): IAutoMovieTextureReference.ISampler["wrapS"] {
  if (code === 33071) return "clamp";
  if (code === 33648) return "mirror";
  return "repeat";
}

function minFilterMode(
  code: unknown,
): IAutoMovieTextureReference.ISampler["minFilter"] {
  if (code === 9728 || code === 9984) return "nearest";
  if (code === 9729 || code === 9985) return "linear";
  if (code === 9986) return "nearestMipmapLinear";
  return "linearMipmapLinear";
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}
