import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAutoMovieJointMapping } from "../../../motion/IAutoMovieJointMapping";
import { takePart } from "../../fault/takePart";
import { readAccessorFloat32 } from "../../gltf/accessor/readAccessorFloat32";
import { decodeGltfMaterials } from "../../gltf/material/decodeGltfMaterials";
import { resolveGltfPrimitiveMaterial } from "../../gltf/material/resolveGltfPrimitiveMaterial";
import { isGltfDracoOnly } from "../../gltf/mesh/isGltfDracoOnly";
import { readGltfMorphTargets } from "../../gltf/mesh/readGltfMorphTargets";
import { readGltfMorphWeights } from "../../gltf/mesh/readGltfMorphWeights";
import { readGltfTargetNames } from "../../gltf/mesh/readGltfTargetNames";
import { readGltfTriangleIndices } from "../../gltf/mesh/readGltfTriangleIndices";
import { readGltfVertexColors } from "../../gltf/mesh/readGltfVertexColors";
import { reportGltfRequirements } from "../../gltf/reportGltfRequirements";
import { selectGltfSceneRoots } from "../../gltf/scene/selectGltfSceneRoots";
import { splitNodeMatrix } from "../../gltf/scene/splitNodeMatrix";
import type { IExportAppearance } from "../admission/IExportAppearance";
import { exportError } from "../admission/exportError";
import type { IExternalAsset } from "./IExternalAsset";
import type { IResolvedExternalRig } from "./IResolvedExternalRig";
import { bakeExternalMatrix } from "./bakeExternalMatrix";
import { decodeExternalPrimitiveSkin } from "./decodeExternalPrimitiveSkin";
import { findExternalCarrierLink } from "./findExternalCarrierLink";
import { resolveExternalRig } from "./resolveExternalRig";

/**
 * Decode an external glTF or GLB appearance into exportable parts, materials,
 * images and skin rig bindings so the exporter plans from the resolved bytes
 * rather than leaving imported appearances out.
 *
 * Returns `null` when the bytes cannot be parsed as glTF 2.0 or yield no
 * drawable geometry, leaving the caller to report the missing appearance
 * without substituting the measurement proxy.
 *
 * @param asset The file as `readExternalAsset` read it, for every model that shows it.
 * @param jointMapping Optional explicit caller node-to-link mapping for `model.rig`.
 */
export function decodeExternalAppearance(
  model: IAutoMovieModel,
  assetId: string,
  asset: IExternalAsset | string,
  errors: IAutoMovieExportError[],
  modelPath: string,
  jointMapping?: IAutoMovieJointMapping,
): IExportAppearance | null {
  if (typeof asset === "string") {
    errors.push(
      exportError(
        "resource",
        modelPath,
        assetId,
        "A readable glTF 2.0 asset",
        asset,
        "Supply a valid glTF or GLB asset.",
      ),
    );
    return null;
  }
  const {
    structure,
    nodes,
    skins,
    mappings,
    images: imageBytes,
  }: IExternalAsset = asset;
  const findings: IAutoMovieGltfInspection.IFinding[] = [...asset.findings];
  reportGltfRequirements(structure, findings);
  const { materials, bakedUvTransforms } = decodeGltfMaterials(
    structure,
    findings,
  );

  // Compute model-space world matrices for all reachable nodes.
  const childrenByIndex: number[][] = nodes.map((): number[] => []);
  for (let i: number = 0; i < structure.parentByIndex.length; ++i) {
    const parent: number | undefined = structure.parentByIndex[i];
    if (parent !== undefined) childrenByIndex[parent]!.push(i);
  }
  const activeRoots: number[] = selectGltfSceneRoots(structure);
  const activeNodes: Set<number> = new Set();
  const worldMatrices: Map<number, number[]> = new Map();
  const identity: number[] = AutoMovieGeometryMatrix4.identity();
  function walk(
    nodeIndex: number,
    parentMatrix: number[],
    active: boolean,
  ): void {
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
  for (const root of activeRoots) walk(root, identity, true);
  // Also compute world matrices for top-level roots outside the active scene so off-scene skeleton joints resolve.
  for (let i: number = 0; i < nodes.length; ++i)
    if (structure.parentByIndex[i] === undefined && !worldMatrices.has(i))
      walk(i, identity, false);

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
    findings,
    jointMapping,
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
    const targetNames: readonly string[] = readGltfTargetNames(rawMesh);
    const defaultMorphWeights: readonly number[] | undefined =
      readGltfMorphWeights(rawNode.weights) ??
      readGltfMorphWeights(rawMesh.weights);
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
      const mode: number = typeof record.mode === "number" ? record.mode : 4;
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
      if (isGltfDracoOnly(structure, record)) {
        findings.push({
          path: `meshes[${meshIndex}].primitives[${primitiveIndex}].extensions.KHR_draco_mesh_compression`,
          reason:
            "Only the Draco stream holds the mesh, and it is not read. The primitive was left out.",
        });
        continue;
      }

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

      const colors: Float32Array | undefined = readGltfVertexColors(
        structure,
        attributes.COLOR_0,
        vertexCount,
        meshIndex,
        primitiveIndex,
        findings,
      );
      let indices: Uint32Array | null | undefined = readGltfTriangleIndices(
        structure,
        record.indices,
        vertexCount,
        mode,
        findings,
      );
      if (indices === undefined) continue;
      let targets: IAutoMovieMeshMorphTarget[] | undefined =
        readGltfMorphTargets(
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
        const decodedSkin = decodeExternalPrimitiveSkin(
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
        const carrier: { readonly link: string; readonly local: number[] } | null =
          findExternalCarrierLink(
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
            const baked = bakeExternalMatrix(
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
            const baked = bakeExternalMatrix(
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
      if (record.material !== undefined && materialId === null)
        findings.push({
          path: `meshes[${meshIndex}].primitives[${primitiveIndex}].material`,
          reason: `The file has no material ${JSON.stringify(record.material)}. The primitive gets the default surface.`,
        });
      const partIndex: number = partCounter++;
      const partId: string =
        rawMesh.primitives.length === 1
          ? `${nodeName}_${partIndex}`
          : `${nodeName}_${primitiveIndex}_${partIndex}`;
      if (materialId !== null) {
        materialId = resolveGltfPrimitiveMaterial(
          materialId,
          partIndex,
          materials,
          bakedUvTransforms,
          uvSlotMap,
          uvByOriginalSlot,
          compactUvs,
        );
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
