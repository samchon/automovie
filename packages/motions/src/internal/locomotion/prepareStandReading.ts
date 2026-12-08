import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareOf as humanSupportCarryPrepareOf } from "../carrier-support/human-support-carry/prepareOf";
import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";
import { preparePoseStand } from "../foot-support/preparePoseStand";
import { prepareStandClock } from "../foot-support/prepareStandClock";
import { settleStand } from "../foot-support/settleStand";
import { SIDES } from "../reference-frames/SIDES";
import type { IPrepareStandReading as IStandReading } from "./IPrepareStandReading";
import { STAND_NO_SWAY as NO_SWAY } from "./STAND_NO_SWAY";
import { prepareStandCarry } from "./prepareStandCarry";
import { prepareStandDisplacement } from "./prepareStandDisplacement";

/** Standing geometry and the posture reader bound to its action clock. */
export function prepareStandReading(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): (duration: number) => IStandReading {
  const stand: IHumanStandSettle = settleStand(context);
  const { on }: IHumanStandSettle = stand;
  const settleAt: ReturnType<typeof prepareStandClock> =
    prepareStandClock(context, stand);
  const pose: ReturnType<typeof preparePoseStand> = preparePoseStand(
    context.body,
    stand,
  );
  const prepareDisplacement: ReturnType<typeof prepareStandDisplacement> | undefined =
    stand.sway === 0
      ? undefined
      : prepareStandDisplacement(context, stand, side);
  const clear: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    context.body,
    SIDES,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (duration: number): IStandReading => {
    const settle: number = settleAt(duration);
    const displacement: ((t: number) => IAutoMovieVector3) | undefined =
      prepareDisplacement?.(duration);
    const carry: ReturnType<typeof humanSupportCarryPrepareOf> | undefined =
      prepareStandCarry(context, on);
    function write(t: number): IAutoMovieMotionHumanPosture {
      const inside: number = Math.min(duration, Math.max(0, t));
      return pose(
        share(inside / settle),
        displacement?.(inside) ?? NO_SWAY,
        carry?.(context.offset + inside),
      );
    }
    function cleared(t: number): IAutoMovieMotionHumanPosture {
      const written: IAutoMovieMotionHumanPosture = write(t);
      return t >= settle ? written : clear(written);
    }
    return {
      stand,
      settle,
      posture: cleared,
      preparePosture: (
        channels: readonly AutoMovieMotionHumanChannel[],
      ): IAutoMovieMotionHumanActionPlan.Read =>
        channels.includes("leftArm") || channels.includes("rightArm")
          ? cleared
          : write,
    };
  };
}
