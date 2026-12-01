import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import { admitHumanLimbSpeed } from "./admitHumanLimbSpeed";
import { fitHumanLimbKey } from "./fitHumanLimbKey";
import { keyHumanLimbPoint } from "./keyHumanLimbPoint";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";
import { radiansHumanCurve } from "./radiansHumanCurve";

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
 * (`fitHumanLimb`), whose swivel comes from the goal's pole (`bend`). The
 * swivel and twist are its seed's, the swivel about the limb's root-to-end
 * line in the fit's seed frame (`AutoMovieEngineHingedArmSwivel`), radians.
 *
 * Swivels are unwrapped along the keys the short way round, as angular key
 * curves are, so the limb turns through the smaller arc between keys. A
 * velocity key declares the place's rate; the rotation, the swivel and the
 * twist pass through it.
 *
 * A law with a pace of its own has the track refused where the hand moves
 * faster (`admitHumanLimbSpeed`).
 */
export function prepareHumanLimbTrack(
  props: IHumanLimbTrackKeys,
): IAutoMovieMotionHumanPreparedLimb {
  const seeds: readonly IAutoMovieSwivelSeed[] = props.keys.map(
    (key: IHumanLimbKey, index: number): IAutoMovieSwivelSeed =>
      fitHumanLimbKey(props, key, index),
  );
  const track: IAutoMovieMotionHumanPreparedLimb = {
    type: "limb",
    ...prepareHumanTrackBase(props),
    limb: props.limb,
    ...(props.input === undefined ? {} : { input: props.input }),
    position: prepareHumanCurve({
      type: "vector",
      keys: props.keys.map(keyHumanLimbPoint),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: props.keys.map(
        (key: IHumanLimbKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type === "stop" ? "stop" : "pass",
          time: key.time,
          value: key.goal.rotation,
        }),
      ),
    }),
    swivel: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: props.keys.map(
          (
            key: IHumanLimbKey,
            index: number,
          ): AutoMovieEngineMotionKeyCurve.IKey => ({
            type: key.type === "stop" ? "stop" : "pass",
            time: key.time,
            value: seeds[index]!.swivel,
          }),
        ),
      }),
    ),
    twist: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        keys: props.keys.map(
          (
            key: IHumanLimbKey,
            index: number,
          ): AutoMovieEngineMotionKeyCurve.IKey => ({
            type: key.type === "stop" ? "stop" : "pass",
            time: key.time,
            value: seeds[index]!.twist ?? 0,
          }),
        ),
      }),
    ),
  };
  if (props.pace !== undefined) admitHumanLimbSpeed(track, props.pace);
  return track;
}
