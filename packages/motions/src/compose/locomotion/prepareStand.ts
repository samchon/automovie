import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieRandom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { prepareHumanArmSwing } from "../../internal/arm-trajectory/swing/prepareHumanArmSwing";
import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";
import { STAND_NO_SWAY as NO_SWAY } from "../../internal/locomotion/STAND_NO_SWAY";
import { STAND_SIDES as SIDES } from "../../internal/locomotion/STAND_SIDES";
import { STAND_SWAY_FREQUENCY } from "../../internal/locomotion/STAND_SWAY_FREQUENCY";
import { preparePoseStand } from "../../internal/foot-support/preparePoseStand";
import { prepareStandCarry } from "./prepareStandCarry";
import { prepareStandClock } from "../../internal/foot-support/prepareStandClock";
import { prepareSwayStand } from "../../internal/locomotion/prepareSwayStand";
import { settleStand } from "./settleStand";

/*
 * Prepare the standing posture read by whole-action posture composers.
 * Parameter context: The fixed action context; the action binds its duration later.
 * Parameter side: The acting side that signs lateral sway; the right when absent.
 * Returns: A stand planner at a positive duration in seconds.
 */
export function prepareStand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide = "right",
): (duration: number) => IAutoMovieMotionHumanActionPlan {
  const read = prepareStandReading(context, side);
  return (duration: number): IAutoMovieMotionHumanActionPlan => {
    const { posture, preparePosture, stand, settle } = read(duration);
    const { on } = stand;
    function plant(
      part: "leftFoot" | "rightFoot",
      support: IAutoMovieMotionHumanContactWindow.ISupport,
    ): IAutoMovieMotionHumanContactWindow {
      return {
        part,
        kind: "plant",
        start: 0,
        end: 1,
        support:
          on === undefined
            ? { ...support }
            : { kind: "prop", subject: on.prop },
      };
    }
    return {
      end: duration,
      events: [{ name: "settled", time: settle }],
      // Once settled, without sway or a moving support, every term is constant.
      ...(stand.sway === 0 && on === undefined && settle < duration
        ? { still: { start: settle, end: duration } }
        : {}),
      contacts: [
        plant("leftFoot", stand.supports.left),
        plant("rightFoot", stand.supports.right),
      ],
      posture,
      preparePosture,
    };
  };
}

/* Standing geometry and the posture reader bound to its action clock. */
function prepareStandReading(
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
    const carry: ReturnType<typeof HumanSupportCarry.prepareOf> | undefined =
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

/* Bind the indexed sway streams before the hold duration is known. */
function prepareStandDisplacement(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
  side: AutoMovieHumanSide,
): (duration: number) => (t: number) => IAutoMovieVector3 {
  const across: IAutoMovieRandom = context.random("swayX");
  const along: IAutoMovieRandom = context.random("swayZ");
  const displace: ReturnType<typeof prepareSwayStand> = prepareSwayStand(
    stand,
    side,
  );
  return (duration: number) => {
    const x: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        across,
        duration,
        STAND_SWAY_FREQUENCY,
      );
    const z: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        along,
        duration,
        STAND_SWAY_FREQUENCY,
      );
    return (t: number): IAutoMovieVector3 => {
      const ratio: number = t / duration;
      return displace(x(ratio), z(ratio));
    };
  };
}

interface IStandReading {
  stand: IHumanStandSettle;
  settle: number;
  posture: IAutoMovieMotionHumanActionPlan.Read;
  preparePosture(channels: readonly AutoMovieMotionHumanChannel[]): IAutoMovieMotionHumanActionPlan.Read;
}
