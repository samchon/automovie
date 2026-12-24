import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRealizeGeometry,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import { AutoMovieGeometryPrimitiveMeshingOperations } from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import { AutoMovieGeometryIndexBytes } from "../../render/AutoMovieGeometryIndexBytes";
import { AutoMovieGeometryNormalBytes } from "../../render/AutoMovieGeometryNormalBytes";
import { AutoMovieGeometryPositionBytes } from "../../render/AutoMovieGeometryPositionBytes";
import { AutoMovieGeometrySkinBytes } from "../../render/AutoMovieGeometrySkinBytes";
import { AutoMovieGeometryUvBytes } from "../../render/AutoMovieGeometryUvBytes";
import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { measureSkinRestBytes } from "./measureSkinRestBytes";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";

const realizeGeometry = AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry;
const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/**
 * Exact geometry cost of one model at one citation tier.
 *
 * Primitives are measured by tessellating them with the engine's own
 * tessellator rather than by a table of formulas: a table would be a second
 * source of truth for how many triangles a sphere has, and the day the
 * tessellator's ring count changes, the budget would still be checking the
 * old number. Bicubic recipes use the same retained finite engine geometry as
 * display; geometryRealization records their incomplete processing
 * independently of cost.
 *
 * Vertex-buffer bytes match `@automovie/render`'s `buildGeometry` and
 * `applyWearShading` uploads: a skin of either kind allocates one 4-slot pair
 * (`24 B/vertex`) and a texture for the influences beyond four,
 * `Uint16Array` and small `<= 65535`-vertex index arrays upload 16-bit indices
 * (`2 B/index`, matching Three's `BufferGeometry.setIndex` `arrayNeedsUint32`
 * threshold), and worn materials expand indexed meshes to non-indexed corners
 * with a `vec2` `wearList` attribute (`8 B/corner`) and zero index bytes.
 */
export function measureRenderModel(
  model: IAutoMovieModel,
  tier: string | null,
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
  for (const part of model.parts) {
    if (part.material !== null) materials.add(part.material);
    const realized: IAutoMovieRealizeGeometry.IResult =
      realizeGeometry(part.geometry);
    if (part.geometry.type === "bicubic-atlas") {
      hasRecipe = true;
      recipeComplete &&= realized.complete;
      for (const message of realized.diagnostics)
        recipeDiagnostics.push(`${part.id}: ${message}`);
    }
    const mesh: IAutoMovieMesh = realized.mesh;
    const buffers: IPreparedMeshBuffers | undefined =
      readPreparedMeshBuffers(mesh);
    const positions: Float32Array | readonly number[] =
      buffers?.positions ?? mesh.positions;
    const normals: Float32Array | readonly number[] | null =
      buffers?.normals !== undefined ? buffers.normals : mesh.normals;
    const uvs: Float32Array | readonly number[] | null =
      buffers?.uvs !== undefined ? buffers.uvs : mesh.uvs;
    const colors: Float32Array | readonly number[] | undefined =
      buffers?.colors !== undefined ? buffers.colors : mesh.colors;
    const reliefWeights: Float32Array | readonly number[] | undefined =
      buffers?.reliefWeights !== undefined
        ? buffers.reliefWeights
        : mesh.reliefWeights;
    const indices: Uint16Array | Uint32Array | readonly number[] | null =
      buffers?.indices !== undefined ? buffers.indices : mesh.indices;
    const count: number = positions.length / 3;
    const worn: boolean =
      part.material !== null &&
      materialById.get(part.material)?.wear !== undefined;
    const skin = mesh.skin ?? mesh.partSkin;
    const skinBytes: number = skin === undefined
      ? 0
      : AutoMovieGeometrySkinBytes;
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
    geometryBytes +=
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
      (skin === undefined ? 0 : measureSkinRestBytes(skin, bufferVertices)) +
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
