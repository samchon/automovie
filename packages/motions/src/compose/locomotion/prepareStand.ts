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
  IAutoMovieRandom,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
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
 * Prepare the standing posture read by whole-action posture composers.
 * Parameter context: The fixed action context; the action binds its duration later.
 * Parameter side: The acting side that signs lateral sway; the right when absent.
 * Returns: A stand planner at a positive duration in seconds.
 * @todo Move the remaining travel, gesture, kneel, door and layered stance
 * composers to native tracks before deleting the live posture reader.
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

/* The standing posture before the stance's settle begins. */
export function standEntry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPosture {
  return prepareStandKeys(context, STAND_SETTLE).entry();
}

/*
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

interface IStandKeys {
  supports: IHumanStandSettle["supports"];
  entry(): IAutoMovieMotionHumanPosture;
  settled(): IAutoMovieMotionHumanPosture;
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
    stand.sway === 0 ? undefined : prepareStandDisplacement(context, stand, side);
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
  const displace: ReturnType<typeof prepareSwayStand> = prepareSwayStand(stand, side);
  return (duration: number) => {
    const x: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(across, duration, STAND_SWAY_FREQUENCY);
    const z: (ratio: number) => number =
      AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(along, duration, STAND_SWAY_FREQUENCY);
    return (t: number): IAutoMovieVector3 => {
      const ratio: number = t / duration;
      return displace(x(ratio), z(ratio));
    };
  };
}

/* Fit the settle inside the hold and admit the entry against that time. */
function prepareStandClock(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
): (duration: number) => number {
  const admit: ReturnType<typeof prepareRequireStandFloor> =
    prepareRequireStandFloor(context, stand);
  return (duration: number): number => {
    AutoMovieMotionHumanRefusal.Bound.above("hold", duration, 0, "s");
    const settle: number = Math.min(STAND_SETTLE, duration);
    admit(settle);
    return settle;
  };
}

/* Carry the stance from its entry world frame along its bearing prop. */
function prepareStandCarry(
  context: IAutoMovieMotionHumanActionContext,
  on: IHumanStandSettle["on"],
): ReturnType<typeof HumanSupportCarry.prepareOf> | undefined {
  if (on === undefined) return undefined;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(on.prop);
  const offset: number = context.offset;
  const origin: IAutoMovieRigidTransform = prop.frame(offset);
  const carry: ReturnType<typeof HumanSupportCarry.prepareOf> = HumanSupportCarry.prepareOf(
    origin,
    (t: number): IAutoMovieRigidTransform => prop.frame(t),
  );
  return (t, read) => carry(t, read ?? (t === offset ? origin : undefined));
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

const NO_SWAY: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
