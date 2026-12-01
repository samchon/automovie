import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareHumanPostureCorrection } from "../../compose/internal/prepareHumanPostureCorrection";
import { HUMAN_BALANCE_TOLERANCE } from "../../compose/internal/HUMAN_BALANCE_TOLERANCE";
import { humanBalanceSupport } from "../../compose/internal/humanBalanceSupport";
import { prepareHumanTrunkBalance } from "../../everyday/internal/prepareHumanTrunkBalance";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";

/*
 * An operated mechanism's balance correction, written with the reach's lean: a
 * hip correction moves the root along the facing onto the feet's support
 * (`HumanPhysics.supportOffset`), a trunk correction tilts the lumbar spine
 * over it (`prepareHumanTrunkBalance`). Either is solved at its knots, the
 * clock's instants within the window among them, on the posture it corrects
 * (the base under the lean) and read from their trajectory
 * (`prepareHumanPostureCorrection`), so a read resolves no posture.
 * Parameter body: The body.
 * Parameter window: The balance window.
 * Parameter base: The plan's base.
 * Parameter clock: The operation's clock.
 * Parameter duration: The plan's seconds.
 * Parameter reachLean: The reach's lean, when the body stands on the floor.
 * Returns: The correction's primitive.
 */
export function operateCorrection(
  body: IAutoMovieMotionHumanBody,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  base: IAutoMovieMotionHumanActionPlan,
  clock: IAutoMovieMotionClock,
  duration: number,
  reachLean: IAutoMovieMotionHumanPrimitive | undefined,
): IAutoMovieMotionHumanPrimitive {
  const trunk: ReturnType<typeof prepareHumanTrunkBalance> | undefined =
    window.by === "trunk" ? prepareHumanTrunkBalance(body) : undefined;
  function exact(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieMotionHumanPosture {
    const weight: number = HumanPhysics.weightAt(window, seconds);
    if (weight === 0) return posture;
    if (trunk !== undefined) return trunk(posture, weight);
    const direction: IAutoMovieVector3 = humanFrameForward(posture.yaw);
    const shift: HumanPhysics.SupportOffset = HumanPhysics.supportOffset(
      humanBalanceSupport(body, posture),
      direction,
    );
    return shift === null || shift === 0
      ? posture
      : {
          ...posture,
          root: AutoMovieEngineVector3.addScaled(
            posture.root,
            direction,
            shift * weight,
          ),
        };
  }
  const trajectory: ReturnType<typeof prepareHumanPostureCorrection> =
    prepareHumanPostureCorrection(
      (seconds: number): IAutoMovieMotionHumanPosture => {
        const below: IAutoMovieMotionHumanPosture = base.posture(seconds);
        return reachLean?.write(below, seconds) ?? below;
      },
      window,
      clock.instants.map(
        (instant: IAutoMovieMotionClock["instants"][number]): number =>
          instant.seconds,
      ),
      exact,
      {
        root: HUMAN_BALANCE_TOLERANCE,
        angle: AutoMovieEngineRomTolerance,
        step: HUMAN_ARM_TRAJECTORY_STEP,
      },
    );
  return {
    ...reachLean,
    channels: reachLean?.channels ?? [window.by === "trunk" ? "trunk" : "root"],
    from: reachLean?.from ?? Math.max(0, window.from),
    to: reachLean?.to ?? Math.min(duration, window.to),
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
      resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
      projection?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[4],
    ): IAutoMovieMotionHumanPosture =>
      trajectory(
        reachLean?.write(posture, seconds, before, resolution, projection) ??
          posture,
        seconds,
      ),
  };
}
