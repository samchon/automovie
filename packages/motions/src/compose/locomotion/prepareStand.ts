import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { preparePoseStand, prepareSwayStand } from "./poseStand";
import { prepareRequireStandFloor, settleStand } from "./settleStand";
import { STAND_SETTLE } from "./STAND_SETTLE";
import { STAND_SWAY_FREQUENCY } from "./STAND_SWAY_FREQUENCY";

/*
 * Prepare a quiet standing entry once when its owning action discovers its
 * final duration after a probe. `prepareStandPart` gives the same stance as
 * tracks, for a command that returns a part.
 * Parameter context: The fixed action context; params.seconds is supplied later.
 * Parameter side: The acting side that signs lateral sway; the right when absent.
 * Returns: A stand planner at a positive duration in seconds.
 * @todo Delete once its last readers prepare a stance as tracks.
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
      events: [{ name: "settled", ratio: settle / duration }],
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

/* The standing posture before the stance's settle begins. */
export function standEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPosture {
  return prepareStandReading({ ...context, params: {} }, "right")(1).posture(0);
}

/* Shared standing geometry and posture readers for a stand or an entry probe. */
function prepareStandReading(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStand.IParams>,
  side: AutoMovieHumanSide,
): (duration: number) => IStandReading {
  const stand: IHumanStandSettle = settleStand(context);
  const { on }: IHumanStandSettle = stand;
  const admit: ReturnType<typeof prepareRequireStandFloor> =
    prepareRequireStandFloor(context, stand);
  const pose: ReturnType<typeof preparePoseStand> = preparePoseStand(
    context.body,
    stand,
  );
  const sway: ReturnType<typeof prepareSwayStand> = prepareSwayStand(
    stand,
    side,
  );
  const clear: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    context.body,
    SIDES,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (duration: number): IStandReading => {
    AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, duration);
    admit(settle);
    const across: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        context.random("swayX"),
        duration,
        STAND_SWAY_FREQUENCY,
      );
    const along: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
        context.random("swayZ"),
        duration,
        STAND_SWAY_FREQUENCY,
      );
    const prop: IAutoMovieMotionHumanPropReader | undefined =
      on === undefined ? undefined : context.prop(on.prop);
    const carry: ReturnType<typeof HumanSupportCarry.prepareOf> | undefined =
      prop === undefined
        ? undefined
        : HumanSupportCarry.prepareOf(
            prop.frame(context.offset),
            (t: number): IAutoMovieRigidTransform => prop.frame(t),
          );
    function write(t: number): IAutoMovieMotionHumanPosture {
      const inside: number = Math.min(duration, Math.max(0, t));
      return pose(
        share(inside / settle),
        sway(across(inside / duration), along(inside / duration)),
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

interface IStandReading {
  stand: IHumanStandSettle;
  settle: number;
  posture: IAutoMovieMotionHumanActionPlan.Read;
  preparePosture(channels: readonly AutoMovieMotionHumanChannel[]): IAutoMovieMotionHumanActionPlan.Read;
}

/*
 * Both arms, which a settling stand keeps clear of its moving thighs, and feet.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
