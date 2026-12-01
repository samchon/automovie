import {
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanWork,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanLimbFit } from "../../posture/internal/HumanLimbFit";
import type { IHumanTrackKeys } from "./IHumanTrackKeys";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * A hand's or foot's goals at keys as a limb track: its place and rotation in
 * the world or a live input's frame, and the swivel and twist the limb takes
 * there, so the evaluator closes the limb on the goal's live frame at each
 * sample (fitting.md, "Limbs"; ozz-animation 744eb9d,
 * `include/ozz/animation/runtime/ik_two_bone_job.h`, whose pole and twist the
 * evaluator reads from these curves).
 *
 * Each key is fitted once, from its own pose and goal and never from another
 * key's solution (fitting.md), by the posture package's limb fit
 * (`HumanLimbFit.fit`), whose swivel comes from the goal's pole (`bend`). The
 * swivel and twist are its seed's, the swivel about the limb's root-to-end
 * line in the fit's seed frame (`AutoMovieEngineHingedArmSwivel`), radians.
 * A key whose fit refuses refuses the track with the fit's typed
 * `AutoMovieMotionHumanRefusal`, its axis prefixed by the key's index; a fit
 * that yields no seed (a chain that is not hinged) is refused as `reach`.
 *
 * Swivels are unwrapped along the keys the short way round, as angular key
 * curves are, so the limb turns through the smaller arc between keys.
 */
export function prepareHumanLimbTrack(
  props: prepareHumanLimbTrack.IProps,
): IAutoMovieMotionHumanPreparedLimb {
  const seeds: IAutoMovieSwivelSeed[] = props.keys.map(
    (key: prepareHumanLimbTrack.IKey, index: number): IAutoMovieSwivelSeed =>
      fitted(props, key, index),
  );
  function scalar(
    read: (seed: IAutoMovieSwivelSeed) => number,
  ): AutoMovieEngineMotionKeyCurve.IKey[] {
    return props.keys.map(
      (
        key: prepareHumanLimbTrack.IKey,
        index: number,
      ): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: key.type,
        time: key.time,
        value: read(seeds[index]!),
      }),
    );
  }
  return {
    type: "limb",
    ...prepareHumanTrackBase(props),
    limb: props.limb,
    ...(props.input === undefined ? {} : { input: props.input }),
    position: prepareHumanCurve({
      type: "vector",
      keys: props.keys.map(
        (
          key: prepareHumanLimbTrack.IKey,
        ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: key.type,
          time: key.time,
          value: key.goal.point,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: props.keys.map(
        (
          key: prepareHumanLimbTrack.IKey,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type,
          time: key.time,
          value: key.goal.rotation,
        }),
      ),
    }),
    swivel: radians(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: scalar((seed: IAutoMovieSwivelSeed): number => seed.swivel),
      }),
    ),
    twist: radians(
      prepareHumanCurve({
        type: "scalar",
        keys: scalar((seed: IAutoMovieSwivelSeed): number => seed.twist ?? 0),
      }),
    ),
  };
}
export namespace prepareHumanLimbTrack {
  /* A limb's goals at keys. */
  export interface IProps extends IHumanTrackKeys {
    /* The performer's body. */
    body: IAutoMovieMotionHumanBody;

    /* The limb. */
    limb: AutoMovieHumanLimb;

    /* The live input whose frame the goals are in; the world when absent. */
    input?: string;

    /* The keys, their times strictly increasing. */
    keys: readonly IKey[];

    /* Told of each fit, for a test. */
    work?: (work: IAutoMovieMotionHumanWork) => void;

    /* The command that prepares the track, named in each reported fit. */
    command: string;
  }

  /* One key of a limb track. */
  export interface IKey {
    /* Whether the hand rests here or passes through. */
    type: "stop" | "pass";

    /* Action seconds. */
    time: number;

    /* The goal in the input's frame, its rotation the hand's or foot's. */
    goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion };

    /* The body's pose at the key before the limb is fitted: its entry state. */
    pose: IAutoMoviePose;

    /* The input's world frame at the key; required with an input. */
    frame?: IAutoMovieRigidTransform;

    /* The arms already placed at the key, whose room the limb keeps. */
    placed?: readonly AutoMovieHumanSide[];
  }
}

/*
 * One key's fit, its goal carried from the input's frame into the world.
 */
function fitted(
  props: prepareHumanLimbTrack.IProps,
  key: prepareHumanLimbTrack.IKey,
  index: number,
): IAutoMovieSwivelSeed {
  if (props.input !== undefined && key.frame === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `keys[${index}].frame`,
      value: undefined,
      reason: `the ${props.limb} goal is in input "${props.input}", whose frame the key lacks`,
      fix: "give each key the input's world frame at its second",
    });
  const goal: IAutoMovieHumanLimbGoal =
    key.frame === undefined ? key.goal : world(key.frame, key.goal);
  props.work?.({
    kind: "fit",
    operation: "HumanLimbFit.fit",
    command: props.command,
  });
  let fit: IAutoMovieSeededChainFit;
  try {
    fit = HumanLimbFit.fit(
      props.body,
      key.pose,
      props.limb,
      goal,
      key.placed ?? [],
    );
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: error.kind,
      axis: `keys[${index}].${error.axis}`,
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    });
  }
  if (fit.seed === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `keys[${index}].goal`,
      value: goal.point,
      reason: `the ${props.limb} took no swivel at its key: its chain is not hinged or is degenerate there`,
      fix: "move the goal within the limb's reach, off its root",
    });
  return fit.seed;
}

/*
 * A goal given in a frame, in the world: its point and bend placed by the
 * frame, its rotation composed after the frame's.
 */
function world(
  frame: IAutoMovieRigidTransform,
  goal: IAutoMovieHumanLimbGoal & { rotation: IAutoMovieQuaternion },
): IAutoMovieHumanLimbGoal {
  return {
    ...goal,
    point: AutoMovieEngineRigidTransform.point(frame, goal.point),
    bend: AutoMovieEngineRigidTransform.point(frame, goal.bend),
    rotation: AutoMovieEngineQuaternion.multiply(frame.rotation, goal.rotation),
  };
}

/*
 * A degree curve's coefficients in radians.
 */
function radians(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  return {
    ...curve,
    coefficients: curve.coefficients.map(
      (value: number): number => (value * Math.PI) / 180,
    ),
  };
}
