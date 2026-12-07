import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { STAND_NO_SWAY as NO_SWAY } from "../locomotion/STAND_NO_SWAY";
import { prepareStandCarry } from "../locomotion/prepareStandCarry";
import { SIDES } from "../reference-frames/SIDES";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import type { IStandKeys } from "./IStandKeys";
import { preparePoseStand } from "./preparePoseStand";
import { prepareStandClock } from "./prepareStandClock";
import { settleStand } from "./settleStand";

/**
 * Read just the standing keys a caller uses. Sway vanishes at both endpoints,
 * and the settled key follows the support to the end of the selected duration.
 */
export function prepareStandKeys(
  context: IAutoMovieMotionHumanActionContext,
  duration: number,
): IStandKeys {
  const stand: IHumanStandSettle = settleStand({
    ...context,
    params: { sway: 0 },
  });
  prepareStandClock(context, stand)(duration);
  const pose: ReturnType<typeof preparePoseStand> = preparePoseStand(
    context.body,
    stand,
  );
  return {
    supports: stand.supports,
    entry: (): IAutoMovieMotionHumanPosture =>
      prepareHumanArmSwing(context.body, SIDES)(pose(0, NO_SWAY)),
    settled: (): IAutoMovieMotionHumanPosture =>
      pose(
        1,
        NO_SWAY,
        prepareStandCarry(context, stand.on)?.(context.offset + duration),
      ),
  };
}
