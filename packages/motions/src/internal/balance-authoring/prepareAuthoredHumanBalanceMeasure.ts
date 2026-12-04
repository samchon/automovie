import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanBalanceReadingHeading } from "../balance-reading/prepareHumanBalanceReadingHeading";
import { AutoMovieEngineKinematics } from "@automovie/engine";
import { humanBalanceReadingProjected } from "../balance-reading/humanBalanceReadingProjected";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { prepareAuthoredHumanBalanceRead } from "./prepareAuthoredHumanBalanceRead";
import { shiftHumanBalanceRead } from "./shiftHumanBalanceRead";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";

/**
 * How well a posture stands: its centre of mass, the support under it, and
 * how far the centre may move before the body must step.
 *
 * Use it to test a stance or a moment of a movement before choosing what to
 * do about it. A small or negative `margin` is the cue for `keep` (shift the
 * hips or the trunk over the support) or for a step
 * (`AutoMovieMotionHumanStep.stance` or `capture`). For the support or the
 * centre alone, `prepareSupport` and `prepareCentre` read the same values.
 *
 * `centre`, `extrapolated` and `omega` are as `prepareCentre` gives them and
 * `support` as `prepareSupport` gives it. `margin` is the metres from the
 * extrapolated centre to the support's nearest edge, positive inside and
 * negative outside; with no `velocity` it is the static margin. `offset` is
 * the metres the centre lies ahead of the support's middle along the
 * posture's heading, negative behind. With `shift`, every reading is of
 * the centre moved by it over the same bearing soles: test a weight shift
 * before making it, and refuse or step when its `margin` is negative. The
 * posture is solved once. Skill and seed change nothing here.
 *
 * Source: the margin of stability, the extrapolated centre's distance to the
 * base of support's boundary (Hof, Gazendam and Sinke 2005).
 *
 * @param context The occurrence's context; its body sets masses and soles.
 * @returns The reader, of a posture, the centre's velocity and the shift: the
 *   balance reading.
 */
export function prepareAuthoredHumanBalanceMeasure(
  context: IAutoMovieMotionHumanActionContext,
): (
  props: IAutoMovieMotionHumanBalance.IMeasure,
) => IAutoMovieMotionHumanBalance.IMeasured {
  const read: (posture: IAutoMovieMotionHumanPosture) => IAuthoredHumanBalanceRead =
    prepareAuthoredHumanBalanceRead(context);
  const heading = prepareHumanBalanceReadingHeading();
  return (
    props: IAutoMovieMotionHumanBalance.IMeasure,
  ): IAutoMovieMotionHumanBalance.IMeasured => {
    const reading: IAuthoredHumanBalanceRead = shiftHumanBalanceRead(read(props.posture), props.shift);
    const weighed: IAutoMovieMotionHumanBalance.ICentred = centreAuthoredHumanBalance(
      reading,
      props.velocity,
    );
    return {
      ...weighed,
      support: { points: reading.hull },
      margin: AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
        reading.hull,
      )(weighed.extrapolated),
      offset: humanBalanceReadingProjected(
        reading.placed,
        heading(props.posture.yaw),
      ),
    };
  };
}
