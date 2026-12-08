import type { IAutoMovieChoosePhysicalSupportFit } from "@automovie/interface";

import type { AutoMovieEnginePhysicalSupportFit } from "../../physics/AutoMovieEnginePhysicalSupportFit";
import type { IPhysicalSupportFitChooseScoredItem } from "./IPhysicalSupportFitChooseScoredItem";
import type { PhysicalSupportFitAngle } from "./PhysicalSupportFitAngle";
import { preparePhysicalSupportFitAngle } from "./preparePhysicalSupportFitAngle";

export function preparePhysicalSupportFitChoose(
  prepared: Pick<
    IAutoMovieChoosePhysicalSupportFit.IInput<AutoMovieEnginePhysicalSupportFit.IFit>,
    "tolerance" | "joints"
  >,
): <Fit extends AutoMovieEnginePhysicalSupportFit.IFit>(
  input: Pick<
    IAutoMovieChoosePhysicalSupportFit.IInput<Fit>,
    "candidates" | "reference"
  >,
) => Fit {
  const angles: readonly PhysicalSupportFitAngle[] = prepared.joints.map(
    preparePhysicalSupportFitAngle,
  );
  return <Fit extends AutoMovieEnginePhysicalSupportFit.IFit>(
    input: Pick<
      IAutoMovieChoosePhysicalSupportFit.IInput<Fit>,
      "candidates" | "reference"
    >,
  ): Fit => {
    if (!input.candidates.length)
    throw new Error("Missing physical support fit candidates");
    const scored: IPhysicalSupportFitChooseScoredItem<Fit>[] = input.candidates.map(
    (fit: Fit): { fit: Fit; error: number; distance: number } => ({
      fit,
      error: Math.max(0, ...Object.values(fit.residuals)),
      distance: input.reference
        ? angles.reduce(
            (sum: number, angle: PhysicalSupportFitAngle): number =>
              sum + angle(fit.targets, input.reference!) ** 2,
            0,
          )
        : 0,
    }),
  );
    const admissible: typeof scored = scored.filter(
    (entry: (typeof scored)[number]): boolean =>
      entry.error <= prepared.tolerance,
  );
    const pool: typeof scored = admissible.length ? admissible : scored;
    return pool.reduce(
    (
      best: (typeof scored)[number],
      entry: (typeof scored)[number],
    ): (typeof scored)[number] =>
      (
        admissible.length
          ? entry.distance < best.distance
          : entry.error < best.error
      )
        ? entry
        : best,
  ).fit;
  };
}
