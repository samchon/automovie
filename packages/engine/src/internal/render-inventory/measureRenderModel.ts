import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineIndexBytes } from "../../render/AutoMovieEngineIndexBytes";
import { AutoMovieEngineNormalBytes } from "../../render/AutoMovieEngineNormalBytes";
import { AutoMovieEnginePositionBytes } from "../../render/AutoMovieEnginePositionBytes";
import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineSkinBytes } from "../../render/AutoMovieEngineSkinBytes";
import { AutoMovieEngineUvBytes } from "../../render/AutoMovieEngineUvBytes";
import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieRealizeGeometry, IAutoMovieRenderModelCost } from "@automovie/interface";

/**
 * Exact geometry cost of one model, memoized by model id.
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
  cache: Map<string, IAutoMovieRenderModelCost>,
  tier?: "hero" | "near" | "far",
): IAutoMovieRenderModelCost {
  const cached: IAutoMovieRenderModelCost | undefined = cache.get(model.id);
  if (cached !== undefined) {
    // A model cited by several level-of-detail tiers, or by both a tier and a
    // plain scene node, has no single tier to report.
    if (cached.tier !== (tier ?? null)) cached.tier = null;
    return cached;
  }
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
      AutoMovieEngineGeometry.realizeGeometry(part.geometry);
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
        (AutoMovieEnginePositionBytes +
          (mesh.normals === null ? 0 : AutoMovieEngineNormalBytes) +
          (mesh.uvs === null ? 0 : AutoMovieEngineUvBytes) +
          (mesh.colors === undefined ? 0 : 3 * Float32Array.BYTES_PER_ELEMENT) +
          (mesh.reliefWeights === undefined
            ? 0
            : Float32Array.BYTES_PER_ELEMENT) +
          (mesh.skin === null ? 0 : AutoMovieEngineSkinBytes)) +
      (mesh.indices === null ? 0 : mesh.indices.length) * AutoMovieEngineIndexBytes;
  }
  const cost: IAutoMovieRenderModelCost = {
    model: model.id,
    tier: tier ?? null,
    parts: model.parts.length,
    vertices,
    triangles,
    materials: [...materials].sort(AutoMovieEngineRenderTarget.compareAutoMovieRenderIds),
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
  cache.set(model.id, cost);
  return cost;
}
