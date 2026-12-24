import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";
import type { ICurveWish } from "./ICurveWish";
import type { SettledSeconds } from "./SettledSeconds";
import { sayAddress } from "./sayAddress";
import { sayMoment } from "./sayMoment";
import { saySeconds } from "./saySeconds";

/**
 * One finding for a duration whose wish follows a curve and did not come to rest.
 *
 * It names the first duration that begins at the moment that missed most or whose curve has a
 * key there, and by how much that moment still misses.
 */
export function curveFinding(
  moments: readonly IAutoMovieResolvedMoment[],
  curves: readonly ICurveWish[],
  { moment, second, miss }: Pick<Extract<SettledSeconds<unknown>, { type: "open" }>, "moment" | "second" | "miss">,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  const { statement, from, to }: ICurveWish = curves.find((
    wish: ICurveWish,
  ): boolean =>
    wish.from === moment || wish.curve.keys.some((key): boolean => key.moment === moment)) ?? curves[0];
  const who: string = statement === null
    ? `the duration from ${sayMoment(moments, from)} to ${sayMoment(moments, to)}`
    : sayAddress(statement);
  return stagedFinding("AutoMovieKinematicsMomentTimes.solve", {
    kind: "undecided",
    value: miss,
    expected: "Wanted seconds that come to rest on the curve that states them",
    reason: `The curve of ${who} wants other seconds each time, because ${sayMoment(moments, moment)} moves with them: read with it at ${saySeconds(second)}, the curve puts it at ${saySeconds(second + miss)}, and one correction did not bring the two together. The last ones are played.`,
    fix: "Let the curve change more slowly, or give its keys at moments that its own passes do not move.",
  });
}
