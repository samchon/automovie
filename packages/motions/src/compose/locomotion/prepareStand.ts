import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { poseStand, swayStand } from "./poseStand";
import { requireStandFloor, settleStand } from "./settleStand";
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
  const stand: IHumanStandSettle = settleStand(context);
  const { on }: IHumanStandSettle = stand;
  return (duration: number): IAutoMovieMotionHumanActionPlan => {
    AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, duration);
    requireStandFloor(context, stand, settle);
    const across: (share: number) => number =
      AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
        context.random("swayX"),
        duration,
        STAND_SWAY_FREQUENCY,
      );
    const along: (share: number) => number =
      AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
        context.random("swayZ"),
        duration,
        STAND_SWAY_FREQUENCY,
      );
    function write(seconds: number): IAutoMovieMotionHumanPosture {
      const t: number = Math.min(duration, Math.max(0, seconds));
      return poseStand(
        context.body,
        stand,
        AutoMovieEngineMotionSampling.minimumJerkShare(t / settle),
        swayStand(stand, side, across(t / duration), along(t / duration)),
        on === undefined
          ? undefined
          : HumanSupportCarry.of(
              (at: number): IAutoMovieRigidTransform =>
                context.prop(on.prop).frame(at),
              context.start,
              context.start + t,
            ),
      );
    }
    return {
      duration,
      events: [{ name: "settled", share: settle / duration }],
      // Once settled, without sway or a moving support, every term is constant.
      ...(stand.sway === 0 && on === undefined && settle < duration
        ? { still: [settle, duration] as const }
        : {}),
      contacts: SIDES.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
          part: `${side}Foot`,
          kind: "plant",
          from: 0,
          to: 1,
          support:
            on === undefined
              ? { ...stand.supports[side] }
              : { kind: "prop", subject: on.prop },
        }),
      ),
      posture: (
        seconds,
        channels,
        resolution,
        projection,
      ): IAutoMovieMotionHumanPosture => {
        const written: IAutoMovieMotionHumanPosture = write(seconds);
        return seconds >= settle ||
          (channels !== undefined &&
            !channels.includes("leftArm") &&
            !channels.includes("rightArm"))
          ? written
          : HumanArmSwing(context.body, written, SIDES, resolution, projection);
      },
    };
  };
}

/*
 * Both arms, which a settling stand keeps clear of its moving thighs, and feet.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
