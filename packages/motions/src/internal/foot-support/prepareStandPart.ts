import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
import type { IHumanStandFoot } from "../../internal/foot-support/IHumanStandFoot";
import type { IHumanStandSettle } from "../../internal/foot-support/IHumanStandSettle";
import { STAND_SETTLE } from "../locomotion/STAND_SETTLE";
import { STAND_SWAY_FREQUENCY } from "../locomotion/STAND_SWAY_FREQUENCY";
import { preparePoseStand } from "./preparePoseStand";
import { prepareRequireStandFloor } from "../../internal/foot-support/prepareRequireStandFloor";
import { prepareSwayStand } from "../locomotion/prepareSwayStand";
import { settleStand } from "../../compose/locomotion/settleStand";

/*
 * A quiet stance over a motion, as tracks: the root from the entry over the
 * feet and then on its sway, each foot rolled flat by the end of the settle,
 * and the column and free arms upright and hanging, clear of the moving
 * thighs. Retained grips continue to drive their own arms and fingers.
 *
 * Every fit is made at a key of the settle. Once settled the feet rest, so
 * only the root moves, on the sway's signals read once each quarter period of
 * their highest frequency (`StandData.SWAY_FREQUENCY`), and the legs close on
 * their feet. On a prop, everything is keyed in the prop's frame.
 * Parameter context: The occurrence's context.
 * Parameter props: The stance's length, sway, side and support.
 */
export function prepareStandPart(
  context: IAutoMovieMotionHumanActionContext,
  props: IStandPartProps,
): IAutoMovieMotionHumanPreparedPart {
  const { end }: IStandPartProps = props;
  const stand: IHumanStandSettle = settleStand({
    ...context,
    params: {
      ...(props.sway === undefined ? {} : { sway: props.sway }),
      ...(props.on === undefined ? {} : { on: { prop: props.on } }),
    },
  });
  const settle: number = Math.min(STAND_SETTLE, end);
  prepareRequireStandFloor(context, stand)(settle);
  const frame: IAutoMovieRigidTransform | undefined =
    stand.on === undefined
      ? undefined
      : context.prop(stand.on.prop).frame(context.offset);
  const pose: ReturnType<typeof preparePoseStand> = preparePoseStand(
    context.body,
    stand,
  );
  const free: AutoMovieHumanSide[] = [];
  const held: Set<AutoMovieMotionHumanChannel> = new Set();
  for (const side of SIDES)
    if (context.entry.holds[side] === undefined) free.push(side);
    else {
      held.add(`${side}Arm`);
      held.add(`${side}Hand`);
    }
  const clear: ReturnType<typeof prepareHumanArmSwing> | undefined =
    free.length === 0 ? undefined : prepareHumanArmSwing(context.body, free);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const keys: readonly IKey[] = SHARES.map((ratio: number): IKey => {
    const written: IAutoMovieMotionHumanPosture = pose(share(ratio), {
      x: 0,
      y: 0,
      z: 0,
    });
    const posture: IAutoMovieMotionHumanPosture =
      ratio === 1 || clear === undefined ? written : clear(written);
    return {
      type: ratio === 0 || ratio === 1 ? "stop" : "pass",
      time: ratio * settle,
      posture,
      pose: resolve(posture).pose,
    };
  });
  const window: IWindow = {
    start: 0,
    end,
    ...(frame === undefined ? {} : { input: SUPPORT }),
  };
  function plant(
    part: "leftFoot" | "rightFoot",
    foot: IHumanStandFoot,
    support: IAutoMovieMotionHumanPreparedContact["support"],
  ): IAutoMovieMotionHumanPreparedContact {
    return {
      part,
      kind: "plant",
      start: 0,
      end: 1,
      ...(foot.type === "planted" ? { socket: foot.pivot.socket } : {}),
      support:
        stand.on === undefined
          ? support
          : { kind: "prop", subject: stand.on.prop },
    };
  }
  return prepareHumanPart({
    tracks: [
      root(context, stand, pose, props, settle, share, window, frame),
      leg(context, "left", keys, window, frame),
      leg(context, "right", keys, window, frame),
      ...joints(keys, end, held),
    ],
    inputs:
      stand.on === undefined
        ? []
        : [
            {
              name: SUPPORT,
              target: { type: "root", entity: stand.on.prop },
            },
          ],
    contacts: [
      plant("leftFoot", stand.feet.left, stand.supports.left),
      plant("rightFoot", stand.feet.right, stand.supports.right),
    ],
    ends: { kind: "standing" },
  });
}

/*
 * The root, on its way over the feet while it settles and on its sway
 * throughout.
 */
function root(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
  pose: ReturnType<typeof preparePoseStand>,
  props: IStandPartProps,
  settle: number,
  share: (u: number) => number,
  window: IWindow,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionHumanPreparedTrack {
  const across: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      context.random("swayX"),
      props.end,
      STAND_SWAY_FREQUENCY,
    );
  const along: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      context.random("swayZ"),
      props.end,
      STAND_SWAY_FREQUENCY,
    );
  const quarters: number =
    stand.sway === 0
      ? 0
      : Math.ceil(4 * STAND_SWAY_FREQUENCY * (props.end - settle));
  const times: readonly number[] = [
    ...SHARES.map((ratio: number): number => ratio * settle),
    ...Array.from(
      { length: quarters },
      (_value: unknown, i: number): number =>
        settle + ((i + 1) / quarters) * (props.end - settle),
    ),
  ];
  const turn: IAutoMovieRigidTransform["rotation"] = humanPostureHeading({
    yaw: stand.feet.yaw,
    pitch: 0,
    roll: 0,
  });
  const sway: ReturnType<typeof prepareSwayStand> = prepareSwayStand(
    stand,
    props.side ?? "right",
  );
  const local: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  return prepareHumanRootTrack({
    ...window,
    position: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const place: IAutoMovieVector3 = pose(
          share(time / settle),
          sway(across(time / props.end), along(time / props.end)),
        ).root;
        return {
          type: i === 0 || i === times.length - 1 ? "stop" : "pass",
          time,
          value: local === undefined ? place : local(place),
        };
      },
    ),
    rotation: [
      {
        type: "stop",
        time: 0,
        value:
          frame === undefined
            ? turn
            : AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(frame.rotation),
                turn,
              ),
      },
    ],
  });
}

/*
 * A leg on its foot, fitted at each key of the settle.
 */
function leg(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  keys: readonly IKey[],
  window: IWindow,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionHumanPreparedTrack {
  const left: boolean = side === "left";
  const framed: IFramed | undefined =
    frame === undefined
      ? undefined
      : {
          frame,
          local: AutoMovieEngineRigidTransform.prepareLocalPoint(frame),
          inverse: AutoMovieEngineQuaternion.inverse(frame.rotation),
        };
  return prepareHumanLimbTrack({
    ...window,
    body: context.body,
    limb: left ? "leftLeg" : "rightLeg",
    command: "AutoMovieMotionHumanBase.stand",
    ...(context.work === undefined ? {} : { work: context.work }),
    keys: keys.map((key: IKey): IHumanLimbKey => {
      const { leftLeg, rightLeg } = key.posture.limbs;
      const goal: IAutoMovieHumanLimbGoal = (left ? leftLeg : rightLeg)!;
      const rotation: IAutoMovieRigidTransform["rotation"] = goal.rotation!;
      return {
        type: key.type,
        time: key.time,
        pose: key.pose,
        ...(framed === undefined
          ? { goal: { ...goal, rotation } }
          : {
              frame: framed.frame,
              goal: {
                ...goal,
                point: framed.local(goal.point),
                rotation: AutoMovieEngineQuaternion.multiply(
                  framed.inverse,
                  rotation,
                ),
                bend: framed.local(goal.bend!),
              },
            }),
      };
    }),
  });
}

/*
 * Every joint a key writes outside the retained grip channels, at the keys.
 */
function joints(
  keys: readonly IKey[],
  end: number,
  held: ReadonlySet<AutoMovieMotionHumanChannel>,
): IAutoMovieMotionHumanPreparedTrack[] {
  // Every bone the keys write, in the order each first appears.
  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    Object.assign(
      {},
      ...keys.map((key: IKey): IAutoMovieMotionHumanPosture["joints"] => key.posture.joints),
    ),
  ) as AutoMovieHumanoidBone[];
  return bones
    .filter((bone) => !held.has(motionHumanChannel(bone)))
    .map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
        prepareHumanJointTrack({
          start: 0,
          end,
          bone,
          blend: "replace",
          angles: keys.map(
            (key: IKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const [x, y, z] = key.posture.joints[bone] ?? [0, 0, 0];
              return { type: key.type, time: key.time, value: { x, y, z } };
            },
          ),
        }),
    );
}

/*
 * A quiet stance over a motion.
 */
interface IStandPartProps {
  /*
   * The motion's length, seconds.
   */
  end: number;

  /*
   * The side whose frame the side-to-side sway is signed in; right when absent.
   */
  side?: AutoMovieHumanSide;

  /*
   * The sway's RMS, metres; scaled by skill when absent.
   */
  sway?: number;

  /*
   * The prop stood on; the one both entry feet stand on when absent.
   */
  on?: string;
}

/*
 * One key of the settle.
 */
interface IKey {
  type: "stop" | "pass";

  /*
   * Action seconds.
   */
  time: number;

  /*
   * The stance's posture there.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * That posture's pose.
   */
  pose: IAutoMoviePose;
}

/*
 * The frame a leg is keyed in, with its inverse readings.
 */
interface IFramed {
  frame: IAutoMovieRigidTransform;
  local: (point: IAutoMovieVector3) => IAutoMovieVector3;
  inverse: IAutoMovieRigidTransform["rotation"];
}

/*
 * A track's window and the frame it is keyed in.
 */
interface IWindow {
  start: number;
  end: number;
  input?: string;
}

/*
 * The shares of the settle its curved paths are keyed at.
 */
const SHARES: readonly number[] = [0, 0.25, 0.5, 0.75, 1];

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/*
 * The input naming the prop stood on.
 */
const SUPPORT: string = "stand.support";
