import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareMotionPart } from "../part/prepareMotionPart";
import { humanInfluenceKeys } from "../../motion-influence/humanInfluenceKeys";
import { withStageWarnings } from "../diagnostics/withStageWarnings";
import type { IHumanTrackKeys } from "../../prepared-tracks/IHumanTrackKeys";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { settleSupportJoints } from "../support/settleSupportJoints";

/**
 * Adds clinical angles over the posture before them through a window: a
 * startle's neck flexion, a fist's curl, a stage's angles over a fall.
 *
 * Additive layer composition follows `guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`
 * (`src/animation/runtime/blending_job.cc`, `BlendingJob::additive_layers`).
 *
 * Each angle is settled where every stated clinical angle is, so a quantity,
 * a skill range and a share of the joint's own range read the same here.
 */
export function preparePoseAdd<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IAdd<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timing: ReturnType<typeof props.phases.influence> = props.phases.influence(
    props,
  );
  if (!timing.success) return timing;
  const settled: ReturnType<typeof settleSupportJoints> = settleSupportJoints(
    context,
    "angles",
    props.angles,
  );
  if (!settled.success) return withStageWarnings(settled, timing);
  const window: IHumanTrackKeys = humanInfluenceKeys(timing.value);
  const value: IAutoMovieMotionHumanPreparedPart = prepareMotionPart({
    tracks: (
      Object.entries(settled.value.joints) as [
        AutoMovieHumanoidBone,
        readonly [number | undefined, number | undefined, number | undefined],
      ][]
    ).map(
      ([bone, angles]): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend: "add",
          angles: [
            {
              type: "stop",
              time: window.start,
              value: { x: angles[0] ?? 0, y: angles[1] ?? 0, z: angles[2] ?? 0 },
            },
          ],
        }),
    ),
    variations: [...(timing.value.uses ?? []), ...settled.value.uses],
  });
  return withStageWarnings({ success: true, value }, timing, settled);
}
