import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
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

import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanJointTrack } from "../prepared/prepareHumanJointTrack";
import type { IHumanLimbKey } from "../prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../prepared/prepareHumanRootTrack";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import { preparePoseStand, prepareSwayStand } from "./poseStand";
import { prepareRequireStandFloor, settleStand } from "./settleStand";
import { STAND_SETTLE } from "./STAND_SETTLE";
import { STAND_SWAY_FREQUENCY } from "./STAND_SWAY_FREQUENCY";

/*
 * A quiet stance over a motion, as tracks: the root from the entry over the
 * feet and then on its sway, each foot rolled flat by the end of the settle,
 * and the column and arms upright and hanging, clear of the moving thighs.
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
  const { duration }: IStandPartProps = props;
  const stand: IHumanStandSettle = settleStand({
    ...context,
    params: {
      ...(props.sway === undefined ? {} : { sway: props.sway }),
      ...(props.on === undefined ? {} : { on: { prop: props.on } }),
    },
  });
  const settle: number = Math.min(STAND_SETTLE, duration);
  prepareRequireStandFloor(context, stand)(settle);
  const frame: IAutoMovieRigidTransform | undefined =
    stand.on === undefined
      ? undefined
      : context.prop(stand.on.prop).frame(context.offset);
  const pose: ReturnType<typeof preparePoseStand> = preparePoseStand(
    context.body,
    stand,
  );
  const clear: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    context.body,
    SIDES,
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const keys: readonly IKey[] = SHARES.map((ratio: number): IKey => {
    const written: IAutoMovieMotionHumanPosture = pose(
      AutoMovieEngineMotionSampling.minimumJerkShare(ratio),
      { x: 0, y: 0, z: 0 },
    );
    const posture: IAutoMovieMotionHumanPosture =
      ratio === 1 ? written : clear(written);
    return {
      type: ratio === 0 || ratio === 1 ? "stop" : "pass",
      time: ratio * settle,
      posture,
      pose: resolve(posture).pose,
    };
  });
  const window: IWindow = {
    from: 0,
    to: duration,
    ...(frame === undefined ? {} : { input: SUPPORT }),
  };
  function plant(
    part: "leftFoot" | "rightFoot",
    support: IAutoMovieMotionHumanPreparedContact["support"],
  ): IAutoMovieMotionHumanPreparedContact {
    return {
      part,
      kind: "plant",
      start: 0,
      end: duration,
      support:
        stand.on === undefined
          ? support
          : { kind: "prop", subject: stand.on.prop },
    };
  }
  return prepareHumanPart({
    tracks: [
      root(context, stand, pose, props, settle, window, frame),
      leg(context, "left", keys, window, frame),
      leg(context, "right", keys, window, frame),
      ...joints(keys, duration),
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
      plant("leftFoot", stand.supports.left),
      plant("rightFoot", stand.supports.right),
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
  window: IWindow,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionHumanPreparedTrack {
  const across: (ratio: number) => number =
    AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
      context.random("swayX"),
      props.duration,
      STAND_SWAY_FREQUENCY,
    );
  const along: (ratio: number) => number =
    AutoMovieEngineMotionSampling.seededSmoothNoisePrepare(
      context.random("swayZ"),
      props.duration,
      STAND_SWAY_FREQUENCY,
    );
  const quarters: number =
    stand.sway === 0
      ? 0
      : Math.ceil(4 * STAND_SWAY_FREQUENCY * (props.duration - settle));
  const times: readonly number[] = [
    ...SHARES.map((ratio: number): number => ratio * settle),
    ...Array.from(
      { length: quarters },
      (_value: unknown, i: number): number =>
        settle + ((i + 1) / quarters) * (props.duration - settle),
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
          AutoMovieEngineMotionSampling.minimumJerkShare(time / settle),
          sway(
            across(time / props.duration),
            along(time / props.duration),
          ),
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
 * Every joint a key writes, at the keys.
 */
function joints(
  keys: readonly IKey[],
  duration: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const bones: readonly AutoMovieHumanoidBone[] = keys
    .flatMap(
      (key: IKey): AutoMovieHumanoidBone[] =>
        Object.keys(key.posture.joints) as AutoMovieHumanoidBone[],
    )
    .filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  return [...bones].map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        from: 0,
        to: duration,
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
export interface IStandPartProps {
  /*
   * The motion's length, seconds.
   */
  duration: number;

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
  from: number;
  to: number;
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
