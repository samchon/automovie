import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import { readAccessorFloat32 } from "../../gltf/accessor/readAccessorFloat32";
import { resolveGltfPrimitiveMaterial } from "../../gltf/material/resolveGltfPrimitiveMaterial";
import { isGltfDracoOnly } from "../../gltf/mesh/isGltfDracoOnly";
import { matchesGltfVertexCount } from "../../gltf/mesh/matchesGltfVertexCount";
import { readGltfMorphTargets } from "../../gltf/mesh/readGltfMorphTargets";
import { readGltfTargetNames } from "../../gltf/mesh/readGltfTargetNames";
import { readGltfTriangleIndices } from "../../gltf/mesh/readGltfTriangleIndices";
import { readGltfVertexColors } from "../../gltf/mesh/readGltfVertexColors";
import type { IExternalAsset } from "./IExternalAsset";
import type { IExternalPrimitive } from "./IExternalPrimitive";

/**
 * Decode a primitive of an imported file at its first use and keep it with the file.
 *
 * @param mesh The mesh record of the file.
 */
export function readExternalPrimitive(
  asset: IExternalAsset,
  mesh: Record<string, unknown> & { readonly primitives: readonly unknown[] },
  meshIndex: number,
  primitiveIndex: number,
): IExternalPrimitive {
  const key: string = `${meshIndex}/${primitiveIndex}`;
  const known: IExternalPrimitive | undefined = asset.primitives.get(key);
  if (known !== undefined) return known;
  const primitive: IExternalPrimitive = decode(
    asset,
    mesh,
    meshIndex,
    primitiveIndex,
  );
  asset.primitives.set(key, primitive);
  return primitive;
}

function decode(
  { structure, materials: { materials, bakedUvTransforms } }: IExternalAsset,
  mesh: Record<string, unknown> & { readonly primitives: readonly unknown[] },
  meshIndex: number,
  primitiveIndex: number,
): IExternalPrimitive {
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const absent: IExternalPrimitive = {
    geometry: null,
    attributes: {},
    material: null,
    findings,
  };
  const path: string = `meshes[${meshIndex}].primitives[${primitiveIndex}]`;
  const primitive: unknown = mesh.primitives[primitiveIndex];
  if (typeof primitive !== "object" || primitive === null) return absent;
  const record: Record<string, unknown> = primitive as Record<string, unknown>;
  const mode: number = typeof record.mode === "number" ? record.mode : 4;
  if (mode !== 4 && mode !== 5 && mode !== 6) {
    findings.push({
      path: `${path}.mode`,
      reason: `Primitive mode ${mode} is not a triangle mesh and was left out.`,
    });
    return absent;
  }
  const attributes: Record<string, unknown> | undefined =
    typeof record.attributes === "object" && record.attributes !== null
      ? (record.attributes as Record<string, unknown>)
      : undefined;
  if (!attributes || typeof attributes.POSITION !== "number") return absent;
  if (isGltfDracoOnly(structure, record)) {
    findings.push({
      path: `${path}.extensions.KHR_draco_mesh_compression`,
      reason:
        "Only the Draco stream holds the mesh, and it is not read. The primitive was left out.",
    });
    return absent;
  }

  const posAccessor: number = attributes.POSITION;
  const positions: Float32Array | null = takePart(
    findings,
    (): Float32Array => readAccessorFloat32(structure.source, posAccessor),
    null,
    "The primitive was left out.",
  );
  if (positions === null) return absent;
  const vertexCount: number = positions.length / 3;
  if (vertexCount === 0) return absent;

  let normals: Float32Array | null = null;
  if (
    typeof attributes.NORMAL === "number" &&
    matchesGltfVertexCount(
      structure,
      attributes.NORMAL,
      vertexCount,
      `${path}.attributes.NORMAL`,
      "Vertex normals were left out.",
      findings,
    )
  ) {
    const normalAccessor: number = attributes.NORMAL;
    normals = takePart(
      findings,
      (): Float32Array => readAccessorFloat32(structure.source, normalAccessor),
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
    if (
      !matchesGltfVertexCount(
        structure,
        uvAccessor,
        vertexCount,
        `${path}.attributes.TEXCOORD_${set}`,
        `TEXCOORD_${set} was left out.`,
        findings,
      )
    )
      continue;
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
  const indices: Uint32Array | null | undefined = readGltfTriangleIndices(
    structure,
    record.indices,
    vertexCount,
    mode,
    findings,
  );
  if (indices === undefined) return absent;
  const targets: IAutoMovieMeshMorphTarget[] | undefined = readGltfMorphTargets(
    structure,
    record.targets,
    readGltfTargetNames(mesh),
    vertexCount,
    meshIndex,
    primitiveIndex,
    findings,
  );

  const declared: string | null =
    typeof record.material === "number" &&
    materials.has(`__ext_mat_${record.material}`)
      ? `__ext_mat_${record.material}`
      : null;
  if (record.material !== undefined && declared === null)
    findings.push({
      path: `${path}.material`,
      reason: `The file has no material ${JSON.stringify(record.material)}. The primitive gets the default surface.`,
    });
  // The coordinates and the material follow from the primitive alone, so its uses share them.
  const material: string | null =
    declared === null
      ? null
      : resolveGltfPrimitiveMaterial(
          declared,
          `${meshIndex}_${primitiveIndex}`,
          materials,
          bakedUvTransforms,
          uvSlotMap,
          uvByOriginalSlot,
          compactUvs,
        );
  const moreUvs: Float32Array[] = compactUvs.slice(1);
  return {
    geometry: {
      type: "mesh",
      mesh: {
        positions,
        normals,
        uvs: compactUvs[0] ?? null,
        ...(moreUvs.length > 0 ? { moreUvs } : {}),
        ...(colors ? { colors } : {}),
        indices,
        skin: null,
        ...(targets ? { targets } : {}),
      },
    },
    attributes,
    material,
    findings,
  };
}
