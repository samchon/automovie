import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";

/**
 * Where the body's weight is and where it is heading: the whole-body centre
 * of mass and the extrapolated centre `x + v / omega` balance is judged by.
 *
 * Use it when only the centre matters (to aim a lean, to place a partner).
 * To judge it against the support in the same reading, use `prepareMeasure`.
 *
 * The centre comes from the body's segment masses on one solve of the
 * posture. `omega = sqrt(g / l)` per second, where `l` is the centre's
 * height above the mean height of the support's corners: the linear
 * inverted pendulum's length, right for a crouch, a raised step and a slope
 * where a fixed leg length is not. Only the horizontal part of `velocity`
 * moves the extrapolated centre, which keeps the centre's height. Skill and
 * seed change nothing here.
 *
 * Refusals: none.
 *
 * Source: the extrapolated centre of mass (Hof, Gazendam and Sinke 2005);
 * the linear inverted pendulum (Kajita et al. 2001).
 *
 * @param context The occurrence's context; its body sets the masses.
 * @returns The reader, of a posture and the centre's velocity: the centre,
 *   its extrapolation and omega, world metres.
 */
export function prepareAuthoredHumanBalanceCentre(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.ICentre,
) => IAutoMovieMotionHumanBalance.ICentred {
  const read: (posture: IAutoMovieMotionHumanPosture) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  return (
    props: IAutoMovieMotionHumanBalance.ICentre,
  ): IAutoMovieMotionHumanBalance.ICentred =>
    centreAuthoredHumanBalance(read(props.posture), props.velocity);
}
