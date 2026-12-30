import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRealizeGeometry,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import * as AutoMovieGeometryPrimitiveMeshingOperations from "../../operations/AutoMovieGeometryPrimitiveMeshingOperations";
import { AutoMovieGeometryIndexBytes } from "../../render/AutoMovieGeometryIndexBytes";
import { AutoMovieGeometryNormalBytes } from "../../render/AutoMovieGeometryNormalBytes";
import { AutoMovieGeometryPositionBytes } from "../../render/AutoMovieGeometryPositionBytes";
import { AutoMovieGeometrySkinBytes } from "../../render/AutoMovieGeometrySkinBytes";
import { AutoMovieGeometryUvBytes } from "../../render/AutoMovieGeometryUvBytes";
import { AutoMovieGeometryText } from "../../text/AutoMovieGeometryText";
import { listRepeatedParts } from "./listRepeatedParts";
import { measureModelLocalBounds } from "./measureModelLocalBounds";
import { measureSkinRestBytes } from "./measureSkinRestBytes";
import { measureSkinSlopeBytes } from "./measureSkinSlopeBytes";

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
 * (`24 B/vertex`), a texture for the influences beyond four and another for how
 * its weights change along it,
 * `Uint16Array` and small `<= 65535`-vertex index arrays upload 16-bit indices
 * (`2 B/index`, matching Three's `BufferGeometry.setIndex` `arrayNeedsUint32`
 * threshold), and worn materials expand indexed meshes to non-indexed corners
 * with a `vec2` `wearList` attribute (`8 B/corner`) and zero index bytes. Parts that
 * repeat one another are drawn from one set of buffers, which counts once, while
 * each of them is drawn with all its vertices and triangles.
 */
export function measureRenderModel(
  model: IAutoMovieModel,
  tier: string | null,
): IAutoMovieRenderModelCost {
  const repeats: Int32Array = listRepeatedParts(model);
  return measure(model, tier, repeats, realizeParts(model, repeats));
}

/** Realize each distinct source once for costs, bounds and unchanged tier parts. */
export function prepareRenderModelInventory(model: IAutoMovieModel) {
  const repeats: Int32Array = listRepeatedParts(model);
  const parts = realizeParts(model, repeats);
  return {
    repeats,
    cost: measure(model, null, repeats, parts),
    bounds: measureModelLocalBounds(model, parts),
    measureTier(candidate: IAutoMovieModel): IAutoMovieRenderModelCost {
      const copies: Int32Array = listRepeatedParts(candidate);
      const realized = realizeParts(candidate, copies, { model, parts });
      return measure(candidate, null, copies, realized);
    },
  };
}

function realizeParts(
  model: IAutoMovieModel,
  repeats: Int32Array,
  source?: {
    readonly model: IAutoMovieModel;
    readonly parts: readonly IAutoMovieRealizeGeometry.IResult[];
  },
): IAutoMovieRealizeGeometry.IResult[] {
  const parts: IAutoMovieRealizeGeometry.IResult[] = [];
  for (const [at, part] of model.parts.entries()) {
    const first: number = repeats[at]!;
    if (first !== at) parts.push(parts[first]!);
    else if (source && source.model.parts[at]?.geometry === part.geometry)
      parts.push(source.parts[at]!);
    else parts.push(realizeGeometry(part.geometry));
  }
  return parts;
}

function measure(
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
