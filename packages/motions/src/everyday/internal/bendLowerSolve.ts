import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { prepareHumanBalanceSupport } from "../../compose/internal/prepareHumanBalanceSupport";
import { BEND_LOWER_STOOP_BACK } from "../../compose/internal/BEND_LOWER_STOOP_BACK";
import { prepareBendLowerLower } from "../../compose/internal/prepareBendLowerLower";
import type { BendLowerWristAt } from "../../compose/internal/BendLowerWristAt";
import { prepareBendLowerPitch } from "./prepareBendLowerPitch";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * Find the least inclination whose moving shoulder reaches the wrist. A
 * low-level query describes one key; a caller observing it as part of a longer
 * action supplies the action's clock and local second. A free key follows the
 * measured stoop retreat or the squat's anchored leg geometry.
 * Parameter balance: Optional sagittal hip shift. Its weight scales only the
 * missing support displacement at the selected posture.
 * Parameter instant: Action clock for the queried key. The standalone key's start
 * and end coincide at zero when absent.
 */
export function prepareBendLowerSolve(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  strategy: IAutoMovieMotionHumanBendLower.ISolved["strategy"],
): (
  upright: IAutoMovieMotionHumanPosture,
  target: IAutoMovieVector3,
  reach?: number,
  balance?: IAutoMovieMotionHumanBalance,
  wristAt?: BendLowerWristAt,
  lateral?: number,
  instant?: bendLowerSolve.IInstant,
) => IAutoMovieMotionHumanBendLower.ISolved {
  const pitch: ReturnType<typeof prepareBendLowerPitch> =
    prepareBendLowerPitch(body, side, strategy);
  const back: number =
    strategy === "stoop" ? BEND_LOWER_STOOP_BACK * body.measure.stature : 0;
  const lowerTo: ReturnType<typeof prepareBendLowerLower> =
    prepareBendLowerLower(body, strategy);
  const supportOf: ReturnType<typeof prepareHumanBalanceSupport> =
    prepareHumanBalanceSupport(body);
  const supportOffset: ReturnType<typeof HumanPhysics.prepareSupportOffset> =
    HumanPhysics.prepareSupportOffset();
  return (
    upright: IAutoMovieMotionHumanPosture,
    target: IAutoMovieVector3,
    reach?: number,
    balance?: IAutoMovieMotionHumanBalance,
    wristAt?: BendLowerWristAt,
    lateral: number = 0,
    instant?: bendLowerSolve.IInstant,
  ): IAutoMovieMotionHumanBendLower.ISolved => {
    let lean: number = back;
    let deg: number = pitch(upright, target, lean, reach, wristAt, lateral);
    if (balance === undefined) return { strategy, lean, pitch: deg };
    const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      { balance },
      {},
      instant?.start ?? 0,
      instant?.timing ?? { end: 0, events: [] },
      instant?.instant,
    );
    const weight: number = HumanPhysics.prepareWeightAt(window)(
      instant?.seconds ?? 0,
    );
    if (window === null || weight === 0) return { strategy, lean, pitch: deg };
    if (window.by !== "hips")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "balance.by",
        value: window.by,
        reason:
          "a lowering key represents the hips' retreat along the standing heading",
        fix: "give hips for balance.by",
      });
    const sine: number = Math.sin((deg * Math.PI) / 180);
    const key: IAutoMovieMotionHumanPosture = lowerTo(
      upright,
      deg,
      1,
      lean * sine,
      lateral,
    );
    const support: IAutoMovieMotionHumanBalance.ISupport = supportOf(key);
    const shift: HumanPhysics.SupportOffset = supportOffset(
      support,
      humanFrameForward(key.yaw),
    );
    if (sine !== 0 && shift !== null && shift !== 0) {
      lean -= (weight * shift) / sine;
      deg = pitch(upright, target, lean, reach, wristAt, lateral);
    }
    return { strategy, lean, pitch: deg };
  };
}

/*
 * The action clock a lowering key is read on.
 */
export namespace bendLowerSolve {
  /*
   * An actual instant and its action event clock for a static lower-key query.
   */
  export interface IInstant {
    /*
     * Absolute film second at the start of the observed action.
     */
    start: number;
    /*
     * Local action second at which the lowering is read.
     */
    seconds: number;
    /*
     * The actual action duration and its named event shares.
     */
    timing: Parameters<typeof HumanPhysics.prepare>[3];
    /*
     * Resolver of any bound declared on another action or cue.
     */
    instant?: IAutoMovieMotionHumanActionContext.Instant;
  }
}
