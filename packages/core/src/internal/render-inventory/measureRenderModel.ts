import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRealizeGeometry,
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import { AutoMovieCoreIndexBytes } from "../../render/AutoMovieCoreIndexBytes";
import { AutoMovieCoreNormalBytes } from "../../render/AutoMovieCoreNormalBytes";
import { AutoMovieCorePositionBytes } from "../../render/AutoMovieCorePositionBytes";
import { AutoMovieCoreSkinBytes } from "../../render/AutoMovieCoreSkinBytes";
import { AutoMovieCoreUvBytes } from "../../render/AutoMovieCoreUvBytes";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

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
 */
export function measureRenderModel(
  model: IAutoMovieModel,
  tier: "hero" | "near" | "far" | null,
): IAutoMovieRenderModelCost {
  let vertices: number = 0;
  let triangles: number = 0;
  let geometryBytes: number = 0;
  let recipeComplete: boolean = true,
    hasRecipe: boolean = false;
  const recipeDiagnostics: string[] = [];
  const materials: Set<string> = new Set<string>();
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
    const count: number = mesh.positions.length / 3;
    vertices += count;
    triangles += mesh.indices === null ? count / 3 : mesh.indices.length / 3;
    geometryBytes +=
      count *
        (AutoMovieCorePositionBytes +
          (mesh.normals === null ? 0 : AutoMovieCoreNormalBytes) +
          (mesh.uvs === null ? 0 : AutoMovieCoreUvBytes) +
          (mesh.colors === undefined ? 0 : 3 * Float32Array.BYTES_PER_ELEMENT) +
          (mesh.reliefWeights === undefined
            ? 0
            : Float32Array.BYTES_PER_ELEMENT) +
          (mesh.skin === null ? 0 : AutoMovieCoreSkinBytes)) +
      (mesh.indices === null ? 0 : mesh.indices.length) * AutoMovieCoreIndexBytes;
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
