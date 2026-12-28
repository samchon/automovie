import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieMeshGeometry,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IAutoMovieJointMapping } from "../../../motion/IAutoMovieJointMapping";
import { readGltfMorphWeights } from "../../gltf/mesh/readGltfMorphWeights";
import { selectGltfSceneRoots } from "../../gltf/scene/selectGltfSceneRoots";
import { splitNodeMatrix } from "../../gltf/scene/splitNodeMatrix";
import type { IExportAppearance } from "../admission/IExportAppearance";
import { exportError } from "../admission/exportError";
import type { IExternalAsset } from "./IExternalAsset";
import type { IExternalPrimitive } from "./IExternalPrimitive";
import type { IResolvedExternalRig } from "./IResolvedExternalRig";
import { bakeExternalMatrix } from "./bakeExternalMatrix";
import { decodeExternalPrimitiveSkin } from "./decodeExternalPrimitiveSkin";
import { findExternalCarrierLink } from "./findExternalCarrierLink";
import { readExternalPrimitive } from "./readExternalPrimitive";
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
 * Nodes that show one mesh by a transform get the same geometry object. Only a skin or a
 * matrix that no transform can hold gives a node vertices of its own.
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
    materials: { materials },
  }: IExternalAsset = asset;
  const findings: IAutoMovieGltfInspection.IFinding[] = [...asset.findings];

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
  const told: Set<IExternalPrimitive> = new Set();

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
    const primitives: readonly unknown[] = rawMesh.primitives;
    const shown: Record<string, unknown> & {
      readonly primitives: readonly unknown[];
    } = { ...rawMesh, primitives };
    const nodeName: string = nodes[nodeIndex]!.name ?? `node_${nodeIndex}`;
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
      primitiveIndex < primitives.length;
      ++primitiveIndex
    ) {
      const primitive: IExternalPrimitive = readExternalPrimitive(
        asset,
        shown,
        meshIndex,
        primitiveIndex,
      );
      if (!told.has(primitive)) {
        told.add(primitive);
        findings.push(...primitive.findings);
      }
      if (primitive.geometry === null) continue;
      const { mesh }: IExternalPrimitive.IGeometry = primitive.geometry;

      let geometry: IAutoMovieMeshGeometry = primitive.geometry;
      let transform: IAutoMovieTransform | null = null;
      let attachedBone: string | null = null;

      if (rawSkin && gltfSkin && gltfSkin.joints.length > 0) {
        const decodedSkin = decodeExternalPrimitiveSkin(
          structure,
          primitive.attributes,
          rawSkin,
          gltfSkin,
          world,
          nodeToLink,
          skinRestMatrices,
          mesh.positions,
          mesh.normals,
          mesh.targets,
          mesh.positions.length / 3,
          findings,
        );
        if (decodedSkin) geometry = own(mesh, decodedSkin);
      }

      if (geometry === primitive.geometry) {
        const carrier: { readonly link: string; readonly local: number[] } | null =
          findExternalCarrierLink(
            nodeIndex,
            structure.parentByIndex,
            nodeToLink,
            world,
            rigWorldMatrices,
          );
        attachedBone = carrier?.link ?? null;
        const matrix: number[] = carrier?.local ?? world;
        const split = splitNodeMatrix(matrix);
        if (split.exact) transform = split.transform;
        else
          geometry = own(
            mesh,
            bakeExternalMatrix(
              mesh.positions,
              mesh.normals,
              mesh.targets,
              mesh.indices,
              matrix,
            ),
          );
      }

      const partIndex: number = parts.length;
      const partId: string =
        primitives.length === 1
          ? `${nodeName}_${partIndex}`
          : `${nodeName}_${primitiveIndex}_${partIndex}`;
      parts.push({
        id: partId,
        name: nodeName,
        geometry,
        material: primitive.material,
        attachedBone,
        transform,
      });
      if (mesh.targets && defaultMorphWeights !== undefined)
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

/** The mesh with the streams that its node moves, sharing the others with the primitive. */
function own(
  mesh: IExternalPrimitive.IMesh,
  { targets, ...moved }: Partial<IExternalPrimitive.IMesh>,
): IAutoMovieMeshGeometry {
  return {
    type: "mesh",
    mesh: { ...mesh, ...moved, ...(targets ? { targets } : {}) },
  };
}
