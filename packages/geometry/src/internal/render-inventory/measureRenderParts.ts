import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRealizeGeometry,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import { AutoMovieGeometryIndexBytes } from "../../render/AutoMovieGeometryIndexBytes";
import { AutoMovieGeometryNormalBytes } from "../../render/AutoMovieGeometryNormalBytes";
import { AutoMovieGeometryPositionBytes } from "../../render/AutoMovieGeometryPositionBytes";
import { AutoMovieGeometrySkinBytes } from "../../render/AutoMovieGeometrySkinBytes";
import { AutoMovieGeometryUvBytes } from "../../render/AutoMovieGeometryUvBytes";
import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { measureSkinRestBytes } from "./measureSkinRestBytes";
import { measureSkinSlopeBytes } from "./measureSkinSlopeBytes";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/** Count the buffers and primitives of the realized parts at one tier. */
export function measureRenderParts(
  model: IAutoMovieModel,
  tier: string | null,
  repeats: Int32Array,
  parts: readonly IAutoMovieRealizeGeometry.IResult[],
): IAutoMovieRenderModelCost {
  let vertices: number = 0;
  let triangles: number = 0;
  let geometryBytes: number = 0;
  let recipeComplete: boolean = true,
    hasRecipe: boolean = false;
  const recipeDiagnostics: string[] = [];
  const materials: Set<string> = new Set<string>();
  const materialById: Map<string, IAutoMovieMaterial> = new Map(
    model.materials.map(
      (material: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [
        material.id,
        material,
      ],
    ),
  );
  for (const [at, part] of model.parts.entries()) {
    if (part.material !== null) materials.add(part.material);
    const realized: IAutoMovieRealizeGeometry.IResult = parts[at]!;
    if (part.geometry.type === "bicubic-atlas") {
      hasRecipe = true;
      recipeComplete &&= realized.complete;
      for (const message of realized.diagnostics)
        recipeDiagnostics.push(`${part.id}: ${message}`);
    }
    const mesh: IAutoMovieMesh = realized.mesh;
    const positions: Float32Array | readonly number[] =
      mesh.positions;
    const normals: Float32Array | readonly number[] | null =
      mesh.normals;
    const uvs: Float32Array | readonly number[] | null =
      mesh.uvs;
    const colors: Float32Array | readonly number[] | undefined =
      mesh.colors;
    const reliefWeights: Float32Array | readonly number[] | undefined =
      mesh.reliefWeights;
    const indices: Uint16Array | Uint32Array | readonly number[] | null =
      mesh.indices;
    const count: number = positions.length / 3;
    const worn: boolean =
      part.material !== null &&
      materialById.get(part.material)?.wear !== undefined;
    const { skin } = mesh;
    const skinBytes: number = skin === null ? 0 : AutoMovieGeometrySkinBytes;
    const bufferVertices: number =
      worn && indices !== null ? indices.length : count;
    const wearListBytes: number = worn ? 2 * Float32Array.BYTES_PER_ELEMENT : 0;
    const indexElementBytes: number =
      indices === null
        ? 0
        : indices instanceof Uint16Array
          ? Uint16Array.BYTES_PER_ELEMENT
          : indices instanceof Uint32Array
            ? Uint32Array.BYTES_PER_ELEMENT
            : count <= 65535
              ? Uint16Array.BYTES_PER_ELEMENT
              : AutoMovieGeometryIndexBytes;
    const indexBytes: number =
      worn || indices === null ? 0 : indices.length * indexElementBytes;
    vertices += count;
    triangles += indices === null ? count / 3 : indices.length / 3;
    if (repeats[at] === at) geometryBytes +=
      bufferVertices *
        (AutoMovieGeometryPositionBytes +
          (normals === null ? 0 : AutoMovieGeometryNormalBytes) +
          ((uvs === null ? 0 : 1) +
            (mesh.moreUvs?.length ??
            0)) * AutoMovieGeometryUvBytes +
          (colors === undefined ? 0 : 3 * Float32Array.BYTES_PER_ELEMENT) +
          (reliefWeights === undefined
            ? 0
            : Float32Array.BYTES_PER_ELEMENT) +
          skinBytes +
          wearListBytes) +
      (skin === null
        ? 0
        : measureSkinRestBytes(skin, bufferVertices) +
          measureSkinSlopeBytes(mesh, bufferVertices, worn)) +
      indexBytes;
  }
  return {
    model: model.id,
    tier,
    parts: model.parts.length,
    vertices,
    triangles,
    materials: [...materials].sort(compareCodeUnits),
    geometryBytes,
    ...(hasRecipe
      ? {
          geometryRealization: {
            complete: recipeComplete,
            diagnostics: recipeDiagnostics,
          },
        }
      : {}),
  };
}
