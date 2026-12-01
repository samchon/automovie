import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanChangeKey } from "./IHumanChangeKey";
import { type IHumanLegKey, prepareHumanLegTrack } from "./prepareHumanLegTrack";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";

/*
 * A posture changed over the one beneath it, as adding tracks: at each key the
 * difference of every joint and of the root from beneath to changed, so the
 * change rides whatever moves beneath it. A leg the change plants on a goal is
 * closed on that goal's ankle instead. A joint or a root that changes at no key
 * by more than the film's refinement has no track.
 *
 * Adding layers follow ozz-animation `744eb9d`,
 * `include/ozz/animation/offline/additive_animation_builder.h`: a track holds
 * its difference from a reference.
 */
export function prepareHumanChange(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const bones: readonly AutoMovieHumanoidBone[] = keys.flatMap(
    (key: IHumanChangeKey): AutoMovieHumanoidBone[] =>
      Object.keys(key.changed.joints) as AutoMovieHumanoidBone[],
  );
  return [
    ...root(keys, from, to),
    ...bones.flatMap(
      (
        bone: AutoMovieHumanoidBone,
        i: number,
      ): IAutoMovieMotionHumanPreparedTrack[] =>
        bones.indexOf(bone) === i ? joint(keys, bone, from, to) : [],
    ),
    ...SIDES.flatMap(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedTrack[] =>
        leg(context, keys, side, from, to),
    ),
  ];
}

/*
 * The root's moves and turns, where any key has one.
 */
function root(
  keys: readonly IHumanChangeKey[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const moves: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieEngineVector3.subtract(
        key.changed.root,
        key.beneath.root,
      ),
    }),
  );
  const turns: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
      type: key.type,
      time: key.time,
      value: AutoMovieEngineQuaternion.multiply(
        humanPostureHeading(key.changed),
        AutoMovieEngineQuaternion.inverse(humanPostureHeading(key.beneath)),
      ),
    }),
  );
  return moves.some(
    (key: AutoMovieEngineMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieEngineVector3.length(key.value) >
      AutoMovieEngineFilmTolerance.REFINEMENT,
  ) ||
    turns.some(
      (key: AutoMovieEngineMotionKeyCurve.IRotationKey): boolean =>
        AutoMovieEngineQuaternion.angle(
          AutoMovieEngineQuaternion.identity(),
          key.value,
        ) > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
    )
    ? [
        prepareHumanRootTrack({
          from,
          to,
          blend: "add",
          position: moves,
          rotation: turns,
        }),
      ]
    : [];
}

/*
 * One joint's differences, where any key has one.
 */
function joint(
  keys: readonly IHumanChangeKey[],
  bone: AutoMovieHumanoidBone,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const angles: readonly AutoMovieEngineMotionKeyCurve.IVectorKey[] = keys.map(
    (key: IHumanChangeKey): AutoMovieEngineMotionKeyCurve.IVectorKey => {
      const beneath: readonly [number, number, number] = anglesOf(
        key.beneath,
        bone,
      );
      const changed: readonly [number, number, number] = anglesOf(
        key.changed,
        bone,
      );
      return {
        type: key.type,
        time: key.time,
        value: {
          x: changed[0] - beneath[0],
          y: changed[1] - beneath[1],
          z: changed[2] - beneath[2],
        },
      };
    },
  );
  return angles.some(
    (key: AutoMovieEngineMotionKeyCurve.IVectorKey): boolean =>
      AutoMovieEngineVector3.length(key.value) > 0,
  )
    ? [prepareHumanJointTrack({ from, to, bone, blend: "add", angles })]
    : [];
}

/*
 * A leg the change plants, closed on its goals' ankles; a key without a goal
 * keeps the goal nearest before it.
 */
function leg(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  side: AutoMovieHumanSide,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const limb: "leftLeg" | "rightLeg" = `${side}Leg`;
  const goaled: readonly IHumanLegKey[] = keys.flatMap(
    (key: IHumanChangeKey): IHumanLegKey[] => {
      const goal: IAutoMovieHumanLimbGoal | undefined = key.changed.limbs[limb];
      const rotation: IAutoMovieQuaternion =
        goal?.rotation ?? context.entry.feet[side].rotation;
      return goal === undefined
        ? []
        : [{ type: key.type, time: key.time, ankle: goal.point, rotation }];
    },
  );
  return goaled.length === 0
    ? []
    : [prepareHumanLegTrack(context, { side, keys: goaled, from, to })];
}

/*
 * A joint's angles in a posture, clinical zero when it sets none.
 */
function anglesOf(
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
): readonly [number, number, number] {
  return posture.joints[bone] ?? [0, 0, 0];
}

/*
 * Both sides.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
