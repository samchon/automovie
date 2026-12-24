import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedDuration,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { timesFinding } from "../path-timing/timesFinding";
import { sayMoment } from "./sayMoment";

/**
 * One finding for each form of a bound that is not solved yet.
 *
 * Each of them would change seconds, so none is passed over.
 *
 * @todo Read a wanted duration from its curve once its keys arrive as numbers of moments.
 * The keys name instants by id now, and nothing here can look an id up.
 */
export function openForms({
  moments,
  durations,
}: AutoMovieKinematicsMomentTimes.IProps): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  return durations.flatMap(({ prefers, from }: IAutoMovieResolvedDuration, index: number) =>
    prefers === null || typeof prefers === "number" || "distance" in prefers ? [] : [
      timesFinding("AutoMovieKinematicsMomentTimes.solve", {
        kind: "unsupported",
        value: index,
        expected: "A wanted duration as a number or a reach",
        reason: `A wanted duration that follows a curve, as after ${sayMoment(moments, from)}, is not solved yet.`,
        fix: "State the wanted seconds as a number.",
      }),
    ]);
}
