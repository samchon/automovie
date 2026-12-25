import {
  AutoMovieGeometryMath,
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
import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import { ACCESSOR_COMPONENTS } from "../../gltf/accessor/ACCESSOR_COMPONENTS";
import type { IAccessorComponent } from "../../gltf/accessor/IAccessorComponent";
import { readAccessor } from "../../gltf/accessor/readAccessor";
import { readAccessorFloat32 } from "../../gltf/accessor/readAccessorFloat32";
import { readAccessorUint32 } from "../../gltf/accessor/readAccessorUint32";
import { decodeDataUri } from "../../gltf/container/decodeDataUri";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { readJointMappings } from "../../gltf/mapping/readJointMappings";
import { object } from "../../gltf/properties/object";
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
  const { materials, bakedUvTransforms } = decodeMaterials(structure);

  // Compute model-space world matrices for all reachable nodes.
  const childrenByIndex: number[][] = nodes.map((): number[] => []);
  for (let i: number = 0; i < structure.parentByIndex.length; ++i) {
    const parent: number | undefined = structure.parentByIndex[i];
    if (parent !== undefined) childrenByIndex[parent]!.push(i);
  }
  const activeRoots: number[] = selectSceneRoots(structure);
  const activeNodes: Set<number> = new Set();
  const worldMatrices: Map<number, number[]> = new Map();
  function walk(nodeIndex: number, parentMatrix: number[], active: boolean): void {
    if (active) activeNodes.add(nodeIndex);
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
    for (const child of childrenByIndex[nodeIndex] ?? [])
      walk(child, world, active);
  }
  for (const root of activeRoots) walk(root, IDENTITY, true);
  // Also compute world matrices for top-level roots outside the active scene so off-scene skeleton joints resolve.
  for (let i: number = 0; i < nodes.length; ++i)
    if (structure.parentByIndex[i] === undefined && !worldMatrices.has(i))
      walk(i, IDENTITY, false);

  // Resolve joint-node -> rig-link mapping and rig rest world matrices.
  const {
    externalRig,
    nodeToLink,
    rigWorldMatrices,
    skinRestMatrices,
  }: IResolvedExternalRig = resolveExternalRig(
    model,
    nodes,
    skins,
    mappings,
    structure.parentByIndex,
    worldMatrices,
  );

  const parts: IAutoMovieModelPart[] = [];
  const partMorphWeights: Map<string, readonly number[]> = new Map();
  let partCounter: number = 0;

  for (const [nodeIndex, world] of worldMatrices) {
    if (!activeNodes.has(nodeIndex)) continue;
    const rawNode: Record<string, unknown> = structure.nodes[
      nodeIndex
    ] as Record<string, unknown>;
    if (typeof rawNode.mesh !== "number") continue;
    const meshIndex: number = rawNode.mesh;
    const rawMesh: Record<string, unknown> | undefined = structure.meshes[
      meshIndex
    ] as Record<string, unknown> | undefined;
    if (!rawMesh || !Array.isArray(rawMesh.primitives)) continue;
    const nodeName: string = nodes[nodeIndex]!.name ?? `node_${nodeIndex}`;
    const targetNames: readonly string[] = readTargetNames(rawMesh);
    const defaultMorphWeights: readonly number[] | undefined =
      readMorphWeights(rawNode.weights) ?? readMorphWeights(rawMesh.weights);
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

      const posAccessor: number = attributes.POSITION;
      const posDecoded: Float32Array | null = takePart(
        findings,
        (): Float32Array => readAccessorFloat32(structure.source, posAccessor),
        null,
        "The primitive was left out.",
      );
      if (posDecoded === null) continue;
      const vertexCount: number = posDecoded.length / 3;
      if (vertexCount === 0) continue;

      let positions: Float32Array = posDecoded;
      let normals: Float32Array | null = null;
      if (typeof attributes.NORMAL === "number") {
        const normalAccessor: number = attributes.NORMAL;
        normals = takePart(
          findings,
          (): Float32Array =>
            readAccessorFloat32(structure.source, normalAccessor),
          null,
          "Vertex normals were left out.",
        );
      }

      // Collect present TEXCOORD_n sets in ascending order, compacting sparse slots and recording the remap.
      const presentUvSets: number[] = [];
      for (const key of Object.keys(attributes)) {
        const match: RegExpExecArray | null = /^TEXCOORD_(\d+)$/u.exec(key);
        if (match !== null && typeof attributes[key] === "number")
          presentUvSets.push(Number(match[1]));
      }
      presentUvSets.sort((a: number, b: number): number => a - b);
      const compactUvs: Float32Array[] = [];
      const uvSlotMap: Map<number, number> = new Map();
      const uvByOriginalSlot: Map<number, Float32Array> = new Map();
      for (const set of presentUvSets) {
        const uvAccessor: number = attributes[`TEXCOORD_${set}`] as number;
        const uvArray: Float32Array | null = takePart(
          findings,
          (): Float32Array => readAccessorFloat32(structure.source, uvAccessor),
          null,
          `TEXCOORD_${set} was left out.`,
        );
        if (uvArray === null) continue;
        uvSlotMap.set(set, compactUvs.length);
        uvByOriginalSlot.set(set, uvArray);
        compactUvs.push(uvArray);
      }

      const colors: Float32Array | undefined = readVertexColors(
        structure,
        attributes.COLOR_0,
        vertexCount,
        meshIndex,
        primitiveIndex,
        findings,
      );
      let indices: Uint32Array | null | undefined = readTriangleIndices(
        structure,
        record.indices,
        vertexCount,
        mode,
        findings,
      );
      if (indices === undefined) continue;
      let targets: IAutoMovieMeshMorphTarget[] | undefined = readMorphTargets(
        structure,
        record.targets,
        targetNames,
        meshIndex,
        primitiveIndex,
        findings,
      );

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
          nodeToLink,
          skinRestMatrices,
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
              indices,
              carrier.local,
            );
            positions = baked.positions;
            normals = baked.normals;
            targets = baked.targets;
            indices = baked.indices;
            transform = null;
          }
        } else {
          const split = splitNodeMatrix(world);
          if (split.exact) {
            transform = split.transform;
          } else {
            const baked = bakeMatrix(
              positions,
              normals,
              targets,
              indices,
              world,
            );
            positions = baked.positions;
            normals = baked.normals;
            targets = baked.targets;
            indices = baked.indices;
            transform = null;
          }
        }
      }

      let materialId: string | null =
        typeof record.material === "number" &&
        materials.has(`__ext_mat_${record.material}`)
          ? `__ext_mat_${record.material}`
          : null;
      const partIndex: number = partCounter++;
      const partId: string =
        rawMesh.primitives.length === 1
          ? `${nodeName}_${partIndex}`
          : `${nodeName}_${primitiveIndex}_${partIndex}`;
      if (materialId !== null) {
        const resolvedMat = resolvePrimitiveMaterial(
          materialId,
          partIndex,
          materials,
          bakedUvTransforms,
          uvSlotMap,
          uvByOriginalSlot,
          compactUvs,
        );
        materialId = resolvedMat;
      }

      const uvs: Float32Array | null = compactUvs[0] ?? null;
      const moreUvs: Float32Array[] = compactUvs.slice(1);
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
      parts.push({
        id: partId,
        name: nodeName,
        geometry: { type: "mesh", mesh },
        material: materialId,
        attachedBone,
        transform,
      });
      if (targets && targets.length > 0 && defaultMorphWeights !== undefined)
        partMorphWeights.set(partId, defaultMorphWeights);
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
    ...(partMorphWeights.size > 0 ? { partMorphWeights } : {}),
    ...(externalRig ? { externalRig } : {}),
  };
}

interface IResolvedExternalRig {
  readonly externalRig: IAutoMovieSkinRig | null;
  readonly nodeToLink: ReadonlyMap<number, string>;
  readonly rigWorldMatrices: ReadonlyMap<string, number[]>;
  readonly skinRestMatrices: ReadonlyMap<string, number[]>;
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
  const skinRestMatrices: Map<string, number[]> = new Map();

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
    return {
      externalRig: null,
      nodeToLink,
      rigWorldMatrices,
      skinRestMatrices: rigWorldMatrices,
    };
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
    return {
      externalRig: null,
      nodeToLink,
      rigWorldMatrices,
      skinRestMatrices,
    };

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

    const mat: number[] = worldMatrices.get(index) ?? IDENTITY;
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
    // Preserve full world scale (e.g. armature unit scale) for skinned rest-pose baking.
    skinRestMatrices.set(id, mat);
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
  return { externalRig, nodeToLink, rigWorldMatrices, skinRestMatrices };
}

function decodePrimitiveSkin(
  structure: IGltfStructure,
  attributes: Record<string, unknown>,
  rawSkin: Record<string, unknown>,
  gltfSkin: IAutoMovieGltfInspection.ISkin,
  meshWorld: number[],
  nodeToLink: ReadonlyMap<number, string>,
  skinRestMatrices: ReadonlyMap<string, number[]>,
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
  const sets = takePart(
    findings,
    () => admitSkinSets(attributes, structure.source.accessors, "primitive"),
    [],
    "The skin was read rigidly.",
  );
  if (sets.length === 0) return null;

  const skinJoints: number[] = Array.isArray(rawSkin.joints)
    ? (rawSkin.joints as number[])
    : gltfSkin.joints;
  let ibmsRaw: Float64Array | null = null;
  if (typeof rawSkin.inverseBindMatrices === "number") {
    const ibmAccessor: number = rawSkin.inverseBindMatrices;
    const readIbms: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, ibmAccessor),
      null,
      "The skin was read rigidly.",
    );
    if (readIbms === null) return null;
    ibmsRaw = readIbms;
  }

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
    const rigRest: number[] | undefined = skinRestMatrices.get(linkId);
    if (rigRest) {
      // Per glTF 2.0 §3.7.3.1, omitted inverseBindMatrices default to identity matrices.
      const ibm: number[] =
        ibmsRaw && (slot + 1) * 16 <= ibmsRaw.length
          ? Array.from(ibmsRaw.subarray(slot * 16, slot * 16 + 16))
          : IDENTITY;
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
  const rawSets: { readonly joints: Float64Array; readonly weights: Float64Array }[] =
    [];
  for (const { joints, weights } of sets) {
    const readJoints: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, joints),
      null,
      "The skin was read rigidly.",
    );
    const readWeights: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, weights),
      null,
      "The skin was read rigidly.",
    );
    if (readJoints === null || readWeights === null) return null;
    rawSets.push({ joints: readJoints, weights: readWeights });
  }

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
  const needsNormals: boolean =
    outNormals !== null ||
    (targets !== undefined && targets.some((target) => target.normals !== null));
  const outTargets:
    | {
        readonly name: string;
        readonly indices?: Uint32Array | number[] | null;
        readonly positions: Float32Array;
        readonly normals: Float32Array | null;
      }[]
    | undefined =
    targets && targets.length > 0
      ? targets.map((target) => ({
          name: target.name,
          ...(target.indices ? { indices: target.indices } : {}),
          positions: new Float32Array(target.positions.length),
          normals: target.normals
            ? new Float32Array(target.normals.length)
            : null,
        }))
      : undefined;
  const targetCursors: Int32Array | null =
    targets && targets.length > 0 ? new Int32Array(targets.length) : null;
  const worldNormalMatrix: readonly number[] | null = needsNormals
    ? inverseTranspose3x3(
        meshWorld[0]!,
        meshWorld[1]!,
        meshWorld[2]!,
        meshWorld[4]!,
        meshWorld[5]!,
        meshWorld[6]!,
        meshWorld[8]!,
        meshWorld[9]!,
        meshWorld[10]!,
      )
    : null;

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
      let hasNm: boolean = false;
      let nm0: number = 0,
        nm1: number = 0,
        nm2: number = 0;
      let nm3: number = 0,
        nm4: number = 0,
        nm5: number = 0;
      let nm6: number = 0,
        nm7: number = 0,
        nm8: number = 0;
      if (needsNormals) {
        const c00: number = m5 * m10 - m6 * m9;
        const c01: number = m2 * m9 - m1 * m10;
        const c02: number = m1 * m6 - m2 * m5;
        const det: number = m0 * c00 + m4 * c01 + m8 * c02;
        if (Math.abs(det) > 0 && Number.isFinite(det)) {
          const invDet: number = 1 / det;
          hasNm = true;
          nm0 = c00 * invDet;
          nm1 = c01 * invDet;
          nm2 = c02 * invDet;
          nm3 = (m6 * m8 - m4 * m10) * invDet;
          nm4 = (m0 * m10 - m2 * m8) * invDet;
          nm5 = (m2 * m4 - m0 * m6) * invDet;
          nm6 = (m4 * m9 - m5 * m8) * invDet;
          nm7 = (m1 * m8 - m0 * m9) * invDet;
          nm8 = (m0 * m5 - m1 * m4) * invDet;
        }
      }
      let baseNormalScale: number = 0;
      if (normals && outNormals) {
        const nx: number = normals[v * 3]!;
        const ny: number = normals[v * 3 + 1]!;
        const nz: number = normals[v * 3 + 2]!;
        const tx: number = hasNm
          ? nm0 * nx + nm1 * ny + nm2 * nz
          : m0 * nx + m4 * ny + m8 * nz;
        const ty: number = hasNm
          ? nm3 * nx + nm4 * ny + nm5 * nz
          : m1 * nx + m5 * ny + m9 * nz;
        const tz: number = hasNm
          ? nm6 * nx + nm7 * ny + nm8 * nz
          : m2 * nx + m6 * ny + m10 * nz;
        const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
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
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          let offset: number;
          if (src.indices) {
            const cursor: number = targetCursors![t]!;
            if (cursor >= src.indices.length || src.indices[cursor] !== v)
              continue;
            offset = cursor * 3;
            targetCursors![t] = cursor + 1;
          } else {
            offset = v * 3;
          }
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            if (dx !== 0 || dy !== 0 || dz !== 0) {
              dst.positions[offset] = m0 * dx + m4 * dy + m8 * dz;
              dst.positions[offset + 1] = m1 * dx + m5 * dy + m9 * dz;
              dst.positions[offset + 2] = m2 * dx + m6 * dy + m10 * dz;
            }
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            if (dnx !== 0 || dny !== 0 || dnz !== 0) {
              const tnx: number = hasNm
                ? nm0 * dnx + nm1 * dny + nm2 * dnz
                : m0 * dnx + m4 * dny + m8 * dnz;
              const tny: number = hasNm
                ? nm3 * dnx + nm4 * dny + nm5 * dnz
                : m1 * dnx + m5 * dny + m9 * dnz;
              const tnz: number = hasNm
                ? nm6 * dnx + nm7 * dny + nm8 * dnz
                : m2 * dnx + m6 * dny + m10 * dnz;
              dst.normals[offset] = tnx * normalInvScale;
              dst.normals[offset + 1] = tny * normalInvScale;
              dst.normals[offset + 2] = tnz * normalInvScale;
            }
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
          const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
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
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          let offset: number;
          if (src.indices) {
            const cursor: number = targetCursors![t]!;
            if (cursor >= src.indices.length || src.indices[cursor] !== v)
              continue;
            offset = cursor * 3;
            targetCursors![t] = cursor + 1;
          } else {
            offset = v * 3;
          }
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            if (dx !== 0 || dy !== 0 || dz !== 0) {
              dst.positions[offset] =
                meshWorld[0]! * dx + meshWorld[4]! * dy + meshWorld[8]! * dz;
              dst.positions[offset + 1] =
                meshWorld[1]! * dx + meshWorld[5]! * dy + meshWorld[9]! * dz;
              dst.positions[offset + 2] =
                meshWorld[2]! * dx + meshWorld[6]! * dy + meshWorld[10]! * dz;
            }
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            if (dnx !== 0 || dny !== 0 || dnz !== 0) {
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
  indices: Uint32Array | null,
  m: readonly number[],
): {
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly targets: IAutoMovieMeshMorphTarget[] | undefined;
  readonly indices: Uint32Array | null;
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
  const det3: number =
    m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) +
    m[4]! * (m[2]! * m[9]! - m[1]! * m[10]!) +
    m[8]! * (m[1]! * m[6]! - m[2]! * m[5]!);
  const needsNormals: boolean =
    normals !== null ||
    (targets !== undefined && targets.some((target) => target.normals !== null));
  const normalMatrix: readonly number[] | null = needsNormals
    ? inverseTranspose3x3(
        m[0]!,
        m[1]!,
        m[2]!,
        m[4]!,
        m[5]!,
        m[6]!,
        m[8]!,
        m[9]!,
        m[10]!,
      )
    : null;
  let outIndices: Uint32Array | null = indices;
  if (det3 < 0) {
    if (indices !== null) {
      outIndices = new Uint32Array(indices);
      for (let i: number = 0; i + 2 < outIndices.length; i += 3) {
        const tmp: number = outIndices[i + 1]!;
        outIndices[i + 1] = outIndices[i + 2]!;
        outIndices[i + 2] = tmp;
      }
    } else {
      const vertexCount: number = positions.length / 3;
      const triCount: number = Math.floor(vertexCount / 3);
      outIndices = new Uint32Array(triCount * 3);
      for (let i: number = 0; i < triCount * 3; i += 3) {
        outIndices[i] = i;
        outIndices[i + 1] = i + 2;
        outIndices[i + 2] = i + 1;
      }
    }
  }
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
      const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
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
            if (dx !== 0 || dy !== 0 || dz !== 0) {
              dstPos[i] = m[0]! * dx + m[4]! * dy + m[8]! * dz;
              dstPos[i + 1] = m[1]! * dx + m[5]! * dy + m[9]! * dz;
              dstPos[i + 2] = m[2]! * dx + m[6]! * dy + m[10]! * dz;
            }
          }
          let dstNorm: Float32Array | null = null;
          if (target.normals) {
            dstNorm = new Float32Array(target.normals.length);
            for (let i: number = 0; i < target.normals.length; i += 3) {
              const dnx: number = target.normals[i]!;
              const dny: number = target.normals[i + 1]!;
              const dnz: number = target.normals[i + 2]!;
              if (dnx === 0 && dny === 0 && dnz === 0) continue;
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
              const vertIdx: number = target.indices
                ? target.indices[i / 3]!
                : i / 3;
              const scale: number =
                baseNormalScales && baseNormalScales[vertIdx]! > 0
                  ? 1 / baseNormalScales[vertIdx]!
                  : 1;
              dstNorm[i] = tnx * scale;
              dstNorm[i + 1] = tny * scale;
              dstNorm[i + 2] = tnz * scale;
            }
          }
          return {
            name: target.name,
            ...(target.indices ? { indices: target.indices } : {}),
            positions: dstPos,
            normals: dstNorm,
          };
        })
      : undefined;
  return {
    positions: outPos,
    normals: outNorm,
    targets: outTargets,
    indices: outIndices,
  };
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

function readMorphWeights(raw: unknown): readonly number[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw.map((value: unknown): number =>
    typeof value === "number" ? value : Number.NaN,
  );
}

function readVertexColors(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
  meshIndex: number,
  primitiveIndex: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): Float32Array | undefined {
  if (typeof accessor !== "number") return undefined;
  const raw: Float64Array | null = takePart(
    findings,
    (): Float64Array => readAccessor(structure.source, accessor),
    null,
    "Vertex colours were left out.",
  );
  if (raw === null) return undefined;
  const stride: number = raw.length / vertexCount;
  if (stride !== 3 && stride !== 4) return undefined;
  const rgb: Float32Array = new Float32Array(vertexCount * 3);
  let minAlpha: number = 1;
  for (let i: number = 0; i < vertexCount; ++i) {
    rgb[i * 3] = Math.min(1, Math.max(0, raw[i * stride]!));
    rgb[i * 3 + 1] = Math.min(1, Math.max(0, raw[i * stride + 1]!));
    rgb[i * 3 + 2] = Math.min(1, Math.max(0, raw[i * stride + 2]!));
    if (stride === 4) {
      const alpha: number = Math.min(1, Math.max(0, raw[i * 4 + 3]!));
      if (alpha < minAlpha) minAlpha = alpha;
    }
  }
  if (stride === 4 && minAlpha < 1) {
    findings.push({
      path: `meshes[${meshIndex}].primitives[${primitiveIndex}].attributes.COLOR_0`,
      reason: `COLOR_0 accessor accessors[${accessor}] supplies VEC4 RGBA vertex alpha (min alpha ${minAlpha}), which RGB vertex colors do not preserve.`,
    });
  }
  return rgb;
}

function readTriangleIndices(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
  mode: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): Uint32Array | null | undefined {
  if (mode === 4) {
    if (typeof accessor !== "number") return null;
    const raw: Uint32Array | null = takePart(
      findings,
      (): Uint32Array => readAccessorUint32(structure.source, accessor),
      null,
      "The primitive was left out.",
    );
    return raw === null ? undefined : raw;
  }
  let source: Uint32Array;
  if (typeof accessor === "number") {
    const raw: Uint32Array | null = takePart(
      findings,
      (): Uint32Array => readAccessorUint32(structure.source, accessor),
      null,
      "The primitive was left out.",
    );
    if (raw === null) return undefined;
    source = raw;
  } else {
    source = Uint32Array.from({ length: vertexCount }, (_, i) => i);
  }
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

/**
 * Read a pure sparse `VEC3` accessor directly into compact `(indices, values)`
 * arrays without allocating a zero-filled dense vertex-count array. Returns
 * `null` when the accessor has a `bufferView` or is not a sparse `VEC3`.
 */
function tryReadSparseVec3(
  structure: IGltfStructure,
  accessorIndex: number,
): { readonly indices: Uint32Array; readonly values: Float32Array } | null {
  const accessor: Record<string, unknown> = object(
    structure.source.accessors[accessorIndex],
    `accessors[${accessorIndex}]`,
  );
  if (
    accessor.bufferView !== undefined ||
    accessor.sparse === undefined ||
    accessor.type !== "VEC3"
  )
    return null;
  const type: number = accessor.componentType as number;
  const component: IAccessorComponent | undefined =
    ACCESSOR_COMPONENTS.get(type);
  if (component === undefined) return null;
  const count: number = accessor.count as number;
  const maximum: number | null =
    accessor.normalized === true ? component.maximum : null;
  const sparse: Record<string, unknown> = object(
    accessor.sparse,
    `accessors[${accessorIndex}].sparse`,
  );
  const sparseCount: number = sparse.count as number;
  const indicesMeta: Record<string, unknown> = object(
    sparse.indices,
    `accessors[${accessorIndex}].sparse.indices`,
  );
  const valuesMeta: Record<string, unknown> = object(
    sparse.values,
    `accessors[${accessorIndex}].sparse.values`,
  );
  const indexComp: IAccessorComponent | undefined = ACCESSOR_COMPONENTS.get(
    indicesMeta.componentType as number,
  );
  if (indexComp === undefined) return null;
  const indexView: Record<string, unknown> = object(
    structure.source.bufferViews[indicesMeta.bufferView as number],
    `bufferViews[${indicesMeta.bufferView as number}]`,
  );
  const valueView: Record<string, unknown> = object(
    structure.source.bufferViews[valuesMeta.bufferView as number],
    `bufferViews[${valuesMeta.bufferView as number}]`,
  );
  const indexPayload: Uint8Array =
    structure.source.payloads[indexView.buffer as number]!;
  const valuePayload: Uint8Array =
    structure.source.payloads[valueView.buffer as number]!;
  const indexStart: number =
    ((indexView.byteOffset as number | undefined) ?? 0) +
    ((indicesMeta.byteOffset as number | undefined) ?? 0);
  const valueStart: number =
    ((valueView.byteOffset as number | undefined) ?? 0) +
    ((valuesMeta.byteOffset as number | undefined) ?? 0);
  const places: DataView = new DataView(
    indexPayload.buffer,
    indexPayload.byteOffset + indexStart,
    indexPayload.byteLength - indexStart,
  );
  const stored: DataView = new DataView(
    valuePayload.buffer,
    valuePayload.byteOffset + valueStart,
    valuePayload.byteLength - valueStart,
  );
  const indices: Uint32Array = new Uint32Array(sparseCount);
  const values: Float32Array = new Float32Array(sparseCount * 3);
  const elemBytes: number = component.bytes * 3;
  let previous: number = -1;
  for (let entry: number = 0; entry < sparseCount; ++entry) {
    const element: number = indexComp.read(places, entry * indexComp.bytes);
    if (element <= previous || element >= count)
      throw new ImportFault(
        `accessors[${accessorIndex}].sparse.indices`,
        `They must rise below ${count}, but entry ${entry} is ${element}.`,
      );
    previous = element;
    indices[entry] = element;
    const srcOffset: number = entry * elemBytes;
    const dstOffset: number = entry * 3;
    for (let c: number = 0; c < 3; ++c) {
      const raw: number = component.read(stored, srcOffset + c * component.bytes);
      values[dstOffset + c] =
        maximum === null ? raw : Math.max(raw / maximum, -1);
    }
  }
  return { indices, values };
}

function zeroMorphTarget(name: string): IAutoMovieMeshMorphTarget {
  return {
    name,
    indices: new Uint32Array(0),
    positions: new Float32Array(0),
    normals: null,
  };
}

function readMorphTargets(
  structure: IGltfStructure,
  rawTargets: unknown,
  targetNames: readonly string[],
  meshIndex: number,
  primitiveIndex: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieMeshMorphTarget[] | undefined {
  if (!Array.isArray(rawTargets) || rawTargets.length === 0) return undefined;
  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (let i: number = 0; i < rawTargets.length; ++i) {
    const entry: unknown = rawTargets[i];
    const name: string = targetNames[i] ?? `target_${i}`;
    const targetPath: string = `meshes[${meshIndex}].primitives[${primitiveIndex}].targets[${i}]`;
    if (typeof entry !== "object" || entry === null) {
      findings.push({
        path: targetPath,
        reason: `Morph target ${i} is not an attribute map; kept as a zero slot to preserve weight indices.`,
      });
      targets.push(zeroMorphTarget(name));
      continue;
    }
    const attrs: Record<string, unknown> = entry as Record<string, unknown>;
    const unsupported: string[] = Object.keys(attrs).filter(
      (key: string): boolean => key !== "POSITION" && key !== "NORMAL",
    );
    if (unsupported.length > 0) {
      findings.push({
        path: targetPath,
        reason: `Morph target ${i} declares unsupported attribute semantics (${unsupported.join(", ")}) which were left out.`,
      });
    }
    if (typeof attrs.POSITION !== "number") {
      if (typeof attrs.NORMAL === "number") {
        const normAccessor: number = attrs.NORMAL;
        const normSparse = takePart(
          findings,
          () => tryReadSparseVec3(structure, normAccessor),
          undefined,
          `Normals of morph target ${i} were left out.`,
        );
        if (normSparse === undefined) {
          targets.push(zeroMorphTarget(name));
          continue;
        }
        if (normSparse !== null) {
          targets.push({
            name,
            indices: normSparse.indices,
            positions: new Float32Array(normSparse.values.length),
            normals: normSparse.values,
          });
          continue;
        }
        const normals: Float32Array | null = takePart(
          findings,
          (): Float32Array =>
            readAccessorFloat32(structure.source, normAccessor),
          null,
          `Normals of morph target ${i} were left out.`,
        );
        if (normals === null) {
          targets.push(zeroMorphTarget(name));
          continue;
        }
        targets.push({
          name,
          positions: new Float32Array(normals.length),
          normals,
        });
        continue;
      }
      if (unsupported.length === 0) {
        findings.push({
          path: targetPath,
          reason: `Morph target ${i} defines neither POSITION nor NORMAL deltas; kept as a zero slot to preserve weight indices.`,
        });
      }
      targets.push(zeroMorphTarget(name));
      continue;
    }
    const posAccessor: number = attrs.POSITION;

    // Preserve pure sparse glTF morph accessors without expanding to dense arrays.
    const posSparse = takePart(
      findings,
      () => tryReadSparseVec3(structure, posAccessor),
      undefined,
      `Morph target ${i} was left out.`,
    );
    if (posSparse === undefined) {
      targets.push(zeroMorphTarget(name));
      continue;
    }
    if (posSparse !== null) {
      if (typeof attrs.NORMAL !== "number") {
        targets.push({
          name,
          indices: posSparse.indices,
          positions: posSparse.values,
          normals: null,
        });
        continue;
      }
      const normAccessor: number = attrs.NORMAL;
      const normSparse = takePart(
        findings,
        () => tryReadSparseVec3(structure, normAccessor),
        undefined,
        `Normals of morph target ${i} were left out.`,
      );
      if (normSparse === undefined) {
        targets.push({
          name,
          indices: posSparse.indices,
          positions: posSparse.values,
          normals: null,
        });
        continue;
      }
      if (normSparse !== null) {
        let sameIndices: boolean =
          posSparse.indices.length === normSparse.indices.length;
        if (sameIndices) {
          for (let k: number = 0; k < posSparse.indices.length; ++k) {
            if (posSparse.indices[k] !== normSparse.indices[k]) {
              sameIndices = false;
              break;
            }
          }
        }
        if (sameIndices) {
          targets.push({
            name,
            indices: posSparse.indices,
            positions: posSparse.values,
            normals: normSparse.values,
          });
          continue;
        }
        // Merge sorted sparse index lists for POSITION and NORMAL.
        const pIdx: Uint32Array = posSparse.indices;
        const nIdx: Uint32Array = normSparse.indices;
        let pi: number = 0;
        let ni: number = 0;
        let mergedCount: number = 0;
        while (pi < pIdx.length && ni < nIdx.length) {
          if (pIdx[pi]! < nIdx[ni]!) ++pi;
          else if (nIdx[ni]! < pIdx[pi]!) ++ni;
          else {
            ++pi;
            ++ni;
          }
          ++mergedCount;
        }
        mergedCount += pIdx.length - pi + (nIdx.length - ni);
        const mergedIndices: Uint32Array = new Uint32Array(mergedCount);
        const mergedPos: Float32Array = new Float32Array(mergedCount * 3);
        const mergedNorm: Float32Array = new Float32Array(mergedCount * 3);
        pi = 0;
        ni = 0;
        let out: number = 0;
        while (pi < pIdx.length || ni < nIdx.length) {
          const takePos: boolean =
            pi < pIdx.length &&
            (ni >= nIdx.length || pIdx[pi]! <= nIdx[ni]!);
          const takeNorm: boolean =
            ni < nIdx.length &&
            (pi >= pIdx.length || nIdx[ni]! <= pIdx[pi]!);
          mergedIndices[out] = takePos ? pIdx[pi]! : nIdx[ni]!;
          const dst: number = out * 3;
          if (takePos) {
            const src: number = pi * 3;
            mergedPos[dst] = posSparse.values[src]!;
            mergedPos[dst + 1] = posSparse.values[src + 1]!;
            mergedPos[dst + 2] = posSparse.values[src + 2]!;
            ++pi;
          }
          if (takeNorm) {
            const src: number = ni * 3;
            mergedNorm[dst] = normSparse.values[src]!;
            mergedNorm[dst + 1] = normSparse.values[src + 1]!;
            mergedNorm[dst + 2] = normSparse.values[src + 2]!;
            ++ni;
          }
          ++out;
        }
        targets.push({
          name,
          indices: mergedIndices,
          positions: mergedPos,
          normals: mergedNorm,
        });
        continue;
      }
    }

    const positions: Float32Array | null = takePart(
      findings,
      (): Float32Array => readAccessorFloat32(structure.source, posAccessor),
      null,
      `Morph target ${i} was left out.`,
    );
    if (positions === null) {
      targets.push(zeroMorphTarget(name));
      continue;
    }
    let normals: Float32Array | null = null;
    if (typeof attrs.NORMAL === "number") {
      const normAccessor: number = attrs.NORMAL;
      normals = takePart(
        findings,
        (): Float32Array => readAccessorFloat32(structure.source, normAccessor),
        null,
        `Normals of morph target ${i} were left out.`,
      );
    }
    targets.push({
      name,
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
      const uri: string = image.uri;
      raw = uri.startsWith("data:")
        ? takePart(
            findings,
            (): Uint8Array => decodeDataUri(uri, `images[${i}].uri`, findings),
            null,
            "The image was left out.",
          )
        : resolveCompanion(uri);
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

interface IBakedUvTransform {
  readonly sourceTexCoord: number;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotationRad: number;
}

function decodeMaterials(structure: IGltfStructure): {
  readonly materials: Map<string, IAutoMovieMaterial>;
  readonly bakedUvTransforms: Map<string, Map<string, IBakedUvTransform>>;
} {
  const result: Map<string, IAutoMovieMaterial> = new Map();
  const bakedUvTransforms: Map<string, Map<string, IBakedUvTransform>> =
    new Map();
  const materials: unknown = structure.document.materials;
  if (!Array.isArray(materials)) return { materials: result, bakedUvTransforms };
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
    matId: string,
    slotKey: string,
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
      const ox: number = offset[0] ?? 0;
      const oy: number = offset[1] ?? 0;
      const sx: number = scale[0] ?? 1;
      const sy: number = scale[1] ?? 1;
      const rotationRad: number =
        typeof t.rotation === "number" ? t.rotation : 0;
      const uniformOrUnrotated: boolean =
        rotationRad === 0 ||
        Math.abs(sx - sy) <= 1e-6 * Math.max(1, Math.abs(sx), Math.abs(sy));
      if (uniformOrUnrotated) {
        transform = {
          offset: { x: ox, y: oy },
          scale: { x: sx, y: sy },
          rotationDeg: (rotationRad * 180) / Math.PI,
        };
      } else {
        let map: Map<string, IBakedUvTransform> | undefined =
          bakedUvTransforms.get(matId);
        if (!map) {
          map = new Map();
          bakedUvTransforms.set(matId, map);
        }
        map.set(slotKey, {
          sourceTexCoord: texCoord,
          offsetX: ox,
          offsetY: oy,
          scaleX: sx,
          scaleY: sy,
          rotationRad,
        });
      }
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
    const matId: string = `__ext_mat_${i}`;
    const pbr: Record<string, unknown> =
      typeof m.pbrMetallicRoughness === "object" &&
      m.pbrMetallicRoughness !== null
        ? (m.pbrMetallicRoughness as Record<string, unknown>)
        : {};
    const baseFactor: readonly number[] = Array.isArray(pbr.baseColorFactor)
      ? (pbr.baseColorFactor as number[])
      : [1, 1, 1, 1];
    // Per glTF 2.0, omitted emissiveFactor defaults to [0, 0, 0].
    const emissiveFactor: readonly number[] = Array.isArray(m.emissiveFactor)
      ? (m.emissiveFactor as number[])
      : [0, 0, 0];
    const hasEmissive: boolean =
      (emissiveFactor[0] ?? 0) > 0 ||
      (emissiveFactor[1] ?? 0) > 0 ||
      (emissiveFactor[2] ?? 0) > 0;
    const emissiveTexture = hasEmissive
      ? bindTexture(matId, "emissiveTexture", m.emissiveTexture, "srgb")
      : null;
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
      id: matId,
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
            r: Math.max(0, emissiveFactor[0] ?? 0),
            g: Math.max(0, emissiveFactor[1] ?? 0),
            b: Math.max(0, emissiveFactor[2] ?? 0),
            a: 1,
            hex: null,
          }
        : null,
      opacity: clamp01(baseFactor[3] ?? 1),
      baseColorTexture: bindTexture(
        matId,
        "baseColorTexture",
        pbr.baseColorTexture,
        "srgb",
      ),
      ...(pbr.metallicRoughnessTexture !== undefined
        ? {
            metallicRoughnessTexture: bindTexture(
              matId,
              "metallicRoughnessTexture",
              pbr.metallicRoughnessTexture,
              "linear",
            ),
          }
        : {}),
      ...(normalInfo
        ? {
            normalTexture: bindTexture(matId, "normalTexture", normalInfo, "linear"),
            ...(typeof normalInfo.scale === "number"
              ? { normalScale: normalInfo.scale }
              : {}),
          }
        : {}),
      ...(occlusionInfo
        ? {
            occlusionTexture: bindTexture(
              matId,
              "occlusionTexture",
              occlusionInfo,
              "linear",
            ),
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
        material.thicknessTexture = bindTexture(
          matId,
          "thicknessTexture",
          volume.thicknessTexture,
          "linear",
        );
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
          matId,
          "specularIntensityTexture",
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
        texture: bindTexture(
          matId,
          "anisotropy.texture",
          anisotropy.anisotropyTexture,
          "linear",
        ),
      };
    }

    result.set(material.id, material);
  }
  return { materials: result, bakedUvTransforms };
}

/**
 * Remap sparse `TEXCOORD_n` indices and bake non-uniform-scale+rotation
 * `KHR_texture_transform` matrices into dedicated UV sets when needed.
 */
function resolvePrimitiveMaterial(
  materialId: string,
  partIndex: number,
  materials: Map<string, IAutoMovieMaterial>,
  bakedUvTransforms: ReadonlyMap<string, ReadonlyMap<string, IBakedUvTransform>>,
  uvSlotMap: ReadonlyMap<number, number>,
  uvByOriginalSlot: ReadonlyMap<number, Float32Array>,
  compactUvs: Float32Array[],
): string {
  const base: IAutoMovieMaterial | undefined = materials.get(materialId);
  if (!base) return materialId;
  const bakedMap: ReadonlyMap<string, IBakedUvTransform> | undefined =
    bakedUvTransforms.get(materialId);
  let hasRemap: boolean = false;
  for (const [orig, compact] of uvSlotMap)
    if (orig !== compact) {
      hasRemap = true;
      break;
    }
  if (!hasRemap && (!bakedMap || bakedMap.size === 0)) return materialId;

  const cloned: IAutoMovieMaterial = {
    ...base,
    id: `${materialId}_p${partIndex}`,
  };
  function adjustSlot(
    slotKey: string,
    tex: IAutoMovieTextureReference | string | null | undefined,
  ): IAutoMovieTextureReference | string | null | undefined {
    if (!tex || typeof tex === "string") return tex;
    const baked: IBakedUvTransform | undefined = bakedMap?.get(slotKey);
    if (baked) {
      const sourceUv: Float32Array | undefined = uvByOriginalSlot.get(
        baked.sourceTexCoord,
      );
      if (sourceUv) {
        const out: Float32Array = new Float32Array(sourceUv.length);
        const c: number = AutoMovieGeometryMath.cos(baked.rotationRad);
        const s: number = AutoMovieGeometryMath.sin(baked.rotationRad);
        // glTF KHR_texture_transform: T(offset) * R(rotation) * S(scale).
        for (let i: number = 0; i < sourceUv.length; i += 2) {
          const u: number = sourceUv[i]!;
          const v: number = sourceUv[i + 1]!;
          out[i] = c * baked.scaleX * u + s * baked.scaleY * v + baked.offsetX;
          out[i + 1] =
            -s * baked.scaleX * u + c * baked.scaleY * v + baked.offsetY;
        }
        const newSlot: number = compactUvs.length;
        compactUvs.push(out);
        return { ...tex, texCoord: newSlot };
      }
    }
    const orig: number = tex.texCoord ?? 0;
    const mapped: number | undefined = uvSlotMap.get(orig);
    if (mapped !== undefined && mapped !== orig)
      return { ...tex, texCoord: mapped };
    return tex;
  }

  cloned.baseColorTexture = adjustSlot(
    "baseColorTexture",
    cloned.baseColorTexture,
  ) as IAutoMovieMaterial["baseColorTexture"];
  if (cloned.metallicRoughnessTexture !== undefined)
    cloned.metallicRoughnessTexture = adjustSlot(
      "metallicRoughnessTexture",
      cloned.metallicRoughnessTexture,
    ) as IAutoMovieMaterial["metallicRoughnessTexture"];
  if (cloned.normalTexture !== undefined)
    cloned.normalTexture = adjustSlot(
      "normalTexture",
      cloned.normalTexture,
    ) as IAutoMovieMaterial["normalTexture"];
  if (cloned.occlusionTexture !== undefined)
    cloned.occlusionTexture = adjustSlot(
      "occlusionTexture",
      cloned.occlusionTexture,
    ) as IAutoMovieMaterial["occlusionTexture"];
  if (cloned.emissiveTexture !== undefined)
    cloned.emissiveTexture = adjustSlot(
      "emissiveTexture",
      cloned.emissiveTexture,
    ) as IAutoMovieMaterial["emissiveTexture"];
  if (cloned.thicknessTexture !== undefined)
    cloned.thicknessTexture = adjustSlot(
      "thicknessTexture",
      cloned.thicknessTexture,
    ) as IAutoMovieMaterial["thicknessTexture"];
  if (cloned.specularIntensityTexture !== undefined)
    cloned.specularIntensityTexture = adjustSlot(
      "specularIntensityTexture",
      cloned.specularIntensityTexture,
    ) as IAutoMovieMaterial["specularIntensityTexture"];
  if (cloned.anisotropy?.texture)
    cloned.anisotropy = {
      ...cloned.anisotropy,
      texture: adjustSlot(
        "anisotropy.texture",
        cloned.anisotropy.texture,
      ) as NonNullable<IAutoMovieMaterial["anisotropy"]>["texture"],
    };

  materials.set(cloned.id, cloned);
  return cloned.id;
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
