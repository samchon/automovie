import type { IAutoMovieAffordance, IAutoMovieViolationCollector } from "@automovie/interface";
import { AutoMovieEngineAffordanceArticulation } from "../../validation/AutoMovieEngineAffordanceArticulation";
import type { SurfaceGraphicModel } from "./SurfaceGraphicModel";

/**
 * Resolve a track's surface on its node's registered model: an unregistered
 * model, an id that is not a `surface` affordance, a surface without positive
 * `width` and `depth`, and an articulated surface without a rigid
 * carrier each raise their own finding.
 */
export function appendSurface(
  model: SurfaceGraphicModel | undefined,
  modelId: string,
  surface: string,
  path: string,
  collector: IAutoMovieViolationCollector,
): void {
  if (model === undefined) {
    collector.push(
      "type",
      path,
      `node's model "${modelId}" must be registered for the shot`,
      modelId,
    );
    return;
  }
  const affordance: IAutoMovieAffordance | undefined = (
    model.affordances ?? []
  ).find((entry: IAutoMovieAffordance): boolean => entry.id === surface);
  if (affordance?.kind !== "surface") {
    collector.push(
      "type",
      path,
      `must name a "surface" affordance of model "${modelId}"`,
      surface,
    );
    return;
  }
  for (const extent of [
    "width",
    "depth",
  ] satisfies (keyof IAutoMovieAffordance)[])
    collector.positive(
      `${path}.${extent}`,
      affordance[extent],
      `surface "${surface}" ${extent} (m)`,
    );
  if (
    affordance.rides !== undefined &&
    AutoMovieEngineAffordanceArticulation.surfaceCarrier(
      affordance,
      model.affordances,
      model.parts,
    ) === undefined
  )
    collector.push(
      "type",
      path,
      `surface "${surface}" must name one rigid carrier on articulation "${affordance.rides}"`,
      affordance.rides,
    );
}
