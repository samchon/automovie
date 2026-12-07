import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanPathError } from "../action-preparation/prepareHumanPathError";
import type { IHumanForceExchangeAnswer } from "../force-exchange/IHumanForceExchangeAnswer";
import type { IHumanForceExchangeThrow } from "../force-exchange/IHumanForceExchangeThrow";
import { prepareHumanForceExchangeAnswer } from "../force-exchange/prepareHumanForceExchangeAnswer";
import { prepareHumanForceExchangeThrown } from "../force-exchange/prepareHumanForceExchangeThrown";
import type { IHumanPathKey } from "../prepared-tracks/IHumanPathKey";
import { placeHumanKeys } from "../prepared-tracks/placeHumanKeys";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { prepareKeyHumanPath } from "../prepared-tracks/prepareKeyHumanPath";
import { prepareAuthoredHumanForcePath } from "./prepareAuthoredHumanForcePath";

/**
 * A drawn body turned over the thrower's fulcrum and thrown: from the break
 * of the answer that began at `from`, the body, rigid in the pose it was
 * drawn to, turns about the thrower's region placed at the break from the
 * momentum the pull left, leaves it where its centre comes level with it,
 * and flies, its centre on the parabola from the release and its orientation
 * from the kept angular momentum, until its lowest joint reaches the floor.
 */
export function prepareAuthoredHumanForcePivot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IPivot<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.end;
  const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
    context,
    start,
    "drawn",
  );
  const thrown: IHumanForceExchangeThrow = prepareHumanForceExchangeThrown(
    context,
    answered,
    props,
  );
  const broken: number = start + answered.broken;
  const land: number = broken + thrown.land;
  // Phases sized on `response` sum the same seconds in another order, so a
  // landing within rounding of their end is in them.
  if (land > end + 1e-9 * Math.max(1, end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "phases",
      value: end,
      feasible: {
        kind: "range",
        minimum: land,
        maximum: null,
        unit: "s",
      },
      reason: `the thrown body lands at ${land.toFixed(3)} s, after the phases end at ${end.toFixed(3)} s`,
      fix: "size the phases on `AutoMovieMotionHumanForce.response` with the fulcrum",
    });
  // The rigid body is the throw's alone: its joints hold the shape it was
  // drawn to, and its root follows the turn and the flight, keyed at the
  // break, the release, the landing and the end and as closely between as
  // the film's refinement needs.
  const path: (t: number) => IAutoMovieRigidTransform = prepareAuthoredHumanForcePath(
    thrown,
    broken,
  );
  const keys: readonly IHumanPathKey[] = prepareKeyHumanPath(path)(
    placeHumanKeys({
      times: [broken, broken + thrown.release, land, end].filter(
        (time: number, i: number, times: readonly number[]): boolean =>
          i === 0 || time > times[i - 1]!,
      ),
      error: prepareHumanPathError(path),
    }),
  );
  return prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start: broken,
        end,
        position: keys.map(
          (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: key.type,
            time: key.time,
            value: key.point,
          }),
        ),
        rotation: keys.map(
          (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type: key.type,
            time: key.time,
            value: key.rotation,
          }),
        ),
      }),
      ...(
        Object.entries(thrown.posture(0).joints) as [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ][]
      ).map(
        ([bone, angles]: [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ]): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            start: broken,
            end,
            bone,
            blend: "replace",
            angles: [
              {
                type: "stop",
                time: broken,
                value: { x: angles[0], y: angles[1], z: angles[2] },
              },
            ],
          }),
      ),
    ],
    contacts: [
      {
        part: "back",
        kind: "bear",
        region: props.on ?? "abdomen",
        start: broken / end,
        end: (broken + thrown.release) / end,
        support: { kind: "person", subject: props.by, region: props.fulcrum },
      },
    ],
    events: [
      { name: "release", time: (broken + thrown.release) },
      { name: "land", time: land },
    ],
  });
}
