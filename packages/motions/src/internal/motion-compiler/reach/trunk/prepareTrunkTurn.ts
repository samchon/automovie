import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../../defaults/defaultsNumber";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../../prepared-tracks/IHumanChangeKey";
import { prepareHumanJointChange } from "../../../prepared-tracks/prepareHumanJointChange";
import { prepareHumanBeneathObservation } from "../../../reference-frames/prepareHumanBeneathObservation";
import { settleHumanNumber } from "../../../seeded-variation/settleHumanNumber";
import type { IAuthoredHumanTrunkDirection } from "../../../trunk-authoring/IAuthoredHumanTrunkDirection";
import { influenceKeyTimes } from "../../../trunk-authoring/influenceKeyTimes";
import { prepareAuthoredHumanTrunkDirection } from "../../../trunk-authoring/prepareAuthoredHumanTrunkDirection";
import { prepareInfluenceKeyWeight } from "../../../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkPoseSpinal } from "../../../trunk-pose/IHumanTrunkPoseSpinal";
import { prepareHumanTrunkPoseTwist } from "../../../trunk-pose/prepareHumanTrunkPoseTwist";
import { prepareHumanTrunkPoseTwistRoom } from "../../../trunk-pose/prepareHumanTrunkPoseTwistRoom";

/**
 * Turns the trunk about the vertical by a yaw, or toward a target.
 *
 * Spine-chain twist distribution with per-joint weights and joint limits
 * follows `guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`
 * (`src/animation/runtime/ik_aim_job.cc`, `IKAimJob`;
 * `samples/look_at/sample_look_at.cc`).
 *
 * @returns The fitted turn, or a parameter finding on `by.degrees` or
 *   `by.target` when the lumbar and thoracic joints cannot take the yaw from
 *   the posture at the window's opening, with `feasible` the yaw they take on
 *   that side (fix: turn less, or turn the feet with a step first).
 */
export function prepareTrunkTurn<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof props.phases.influence> = props.phases.influence(
    props,
  );
  if (!timed.success) return timed;
  const influence: IAutoMovieMotionInfluence = timed.value;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const righting: boolean = props.righting ?? false;
  const postureAt: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  const initial: ReturnType<typeof postureAt> = postureAt(influence.start);
  if (!initial.success) return withContactWarnings(initial, timed);
  const opening: IAutoMovieMotionHumanPosture = initial.value;
  const oriented: ReturnType<typeof prepareAuthoredHumanTrunkDirection> =
    prepareAuthoredHumanTrunkDirection(
      context,
      props.by.type === "yaw" ? undefined : props.by,
      opening,
      influence.start,
      0,
      "by",
    );
  if (!oriented.success) return withContactWarnings(oriented, timed, initial);
  const direction: IAuthoredHumanTrunkDirection = oriented.value;
  // The turn's split between the lumbar and the thoracic spine.
  const lumbar: IAutoMovieMotionHumanDefault.INumbered =
    defaultsNumber(context, {
      key: "trunk.twist.lumbar",
    });
  const thoracic: IAutoMovieMotionHumanDefault.INumbered =
    defaultsNumber(context, {
      key: "trunk.twist.thoracic",
    });
  const weights: IHumanTrunkPoseSpinal = {
    lumbar: lumbar.value,
    thoracic: thoracic.value,
    cervical: 0,
  };
  const stated: ReturnType<typeof settleHumanNumber> | undefined =
    props.by.type === "yaw"
      ? settleHumanNumber(context, "by.degrees", props.by.degrees)
      : undefined;
  if (stated?.success === false)
    return withContactWarnings(stated, timed, initial, oriented);
  const degrees: number | undefined = stated?.value.value;
  const yaw: IAuthoredHumanTrunkDirection["azimuth"] =
    degrees === undefined
      ? direction.azimuth
      : (): ReturnType<IAuthoredHumanTrunkDirection["azimuth"]> => ({
          success: true,
          value: degrees,
        });
  const first: ReturnType<typeof yaw> = yaw(opening, influence.start);
  if (!first.success)
    return withContactWarnings(first, timed, initial, oriented);
  const initialYaw: number = first.value;
  const warnings: IAutoMovieMotionError[] = [
    ...(timed.warnings ?? []),
    ...(initial.warnings ?? []),
    ...(oriented.warnings ?? []),
    ...(stated?.warnings ?? []),
    ...(first.warnings ?? []),
  ];
  const asked: number = initialYaw * influence.peak;
  const room: number = prepareHumanTrunkPoseTwistRoom(body, weights)(
    opening,
    Math.sign(asked),
  );
  if (Math.abs(asked) > room)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      axis: props.by.type === "yaw" ? "by.degrees" : "by.target",
      value: asked,
      feasible: {
        kind: "range",
        minimum: asked < 0 ? -room : 0,
        maximum: asked < 0 ? 0 : room,
        unit: "degrees",
      },
      reason: `the lumbar and thoracic joints turn ${room.toFixed(1)} degrees that way from where they stand, short of the ${Math.abs(asked).toFixed(1)} asked`,
      fix: "turn less, or turn the feet with a step first",
    }, context.offset + influence.start), { warnings });
  const twist: ReturnType<typeof prepareHumanTrunkPoseTwist> =
    prepareHumanTrunkPoseTwist(body, weights, righting);
  const weight: (t: number) => number =
    prepareInfluenceKeyWeight(influence);
  const keys: IHumanChangeKey[] = [];
  for (const key of influenceKeyTimes(influence, direction.live)) {
    const sample: ReturnType<typeof postureAt> = key.time === influence.start
      ? { success: true, value: opening }
      : postureAt(key.time);
    if (!sample.success) return withContactWarnings(sample, { warnings });
    warnings.push(...(sample.warnings ?? []));
    const beneath: IAutoMovieMotionHumanPosture = sample.value;
    const angle: ReturnType<typeof yaw> = key.time === influence.start
      ? { success: true, value: initialYaw }
      : yaw(beneath, key.time);
    if (!angle.success) return withContactWarnings(angle, { warnings });
    warnings.push(...(angle.warnings ?? []));
    keys.push({
      ...key,
      beneath,
      changed: twist(beneath, angle.value * weight(key.time)),
    });
  }
  const bones: readonly AutoMovieHumanoidBone[] = righting
    ? ["spine", "chest", "neck", "head"]
    : ["spine", "chest"];
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: bones.flatMap(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
        prepareHumanJointChange(keys, bone, influence.start, influence.end),
    ),
    defaults: [lumbar.use, thoracic.use],
    variations: [...(influence.uses ?? []), ...(stated?.value.uses ?? [])],
  });
  return withContactWarnings({ success: true, value }, { warnings });
}
