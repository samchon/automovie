import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { carryHumanRootEntryVelocity } from "../prepared-tracks/carryHumanRootEntryVelocity";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import { prepareExternalHumanFrame } from "../reference-frames/prepareExternalHumanFrame";

/**
 * Bring the whole body into a given posture over a window, in a frame that
 * may move, and keep it there: a body draped over a saddle, a carried body
 * lifted over its carrier's shoulder, a gymnast set down on a beam.
 */
export function baseSettle(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISettle<string>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the window closes at ${end.toFixed(3)} s, not after it opens at ${start.toFixed(3)} s`,
      fix: "name a closing instant later than the opening one",
    });
  const last: number = props.phases.end;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const frame = prepareExternalHumanFrame(context, props.frame);
  const opening: IAutoMovieMotionFrameSample | undefined =
    start === 0 ? frame.sample(start) : undefined;
  const reference: IAutoMovieRigidTransform =
    opening?.transform ?? frame.at(start);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    reference.rotation,
  );
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    entry.root,
    reference.position,
  );
  const position: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverse,
    offset,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(inverse, humanPostureHeading(entry)),
  );
  const velocity: IAutoMovieVector3 | undefined =
    opening === undefined
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.subtract(
              context.entry.velocity.linear,
              opening.velocity,
            ),
            AutoMovieEngineVector3.cross(opening.angularVelocity, offset),
          ),
        );
  const via: readonly IAutoMovieMotionFrameTarget[] = props.via ?? [];
  const passes: AutoMovieEngineMotionKeyCurve.IVectorKey[] = via.map(
    (
      point: IAutoMovieMotionFrameTarget,
      i: number,
    ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
      const time: number =
        start + ((i + 1) * (end - start)) / (via.length + 1);
      return {
        type: "pass",
        time,
        value: AutoMovieEngineRigidTransform.prepareRelative(frame.at(time))(
          AutoMovieMotionHumanFrame.prepareAt(context, { target: point })(
            time,
          ),
        ).position,
      };
    },
  );
  const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
    { type: "stop", time: start, value: 0 },
    { type: "stop", time: end, value: 1 },
  ];
  const joints: IAutoMovieMotionHumanPreparedJoint[] = (
    Object.entries(props.posture.joints) as [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ][]
  ).map(
    ([bone, angles]: [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ]): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start,
        end: last,
        weight,
        bone,
        angles: [
          {
            type: "stop",
            time: end,
            value: { x: angles[0], y: angles[1], z: angles[2] },
          },
        ],
        blend: "replace",
      }),
  );
  return prepareHumanPart({
    tracks: [
      ...AutoMovieMotionHumanBase.entered(context, props).tracks,
      carryHumanRootEntryVelocity(
        prepareHumanRootTrack({
          start,
          end: last,
          input: "settle",
          position: [
            { type: "stop", time: start, value: position },
            ...passes,
            { type: "stop", time: end, value: props.posture.root },
          ],
          rotation: [
            { type: "stop", time: start, value: rotation },
            {
              type: "stop",
              time: end,
              value: humanPostureHeading(props.posture),
            },
          ],
        }),
        velocity,
      ),
      ...joints,
    ],
    inputs: [{ name: "settle", target: props.frame }],
  });
}
