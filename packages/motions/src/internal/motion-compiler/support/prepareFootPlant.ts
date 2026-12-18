import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { humanInfluenceKeys } from "../../motion-influence/humanInfluenceKeys";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../../pool-transitions/prepareLiveHumanLegGoal";
import { readHumanPhaseSpan } from "../../phase-clock/readHumanPhaseSpan";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { forward } from "../../foot/forward";
import { preparePlantPivot } from "./foot-plant/preparePlantPivot";
import { preparePlantRock } from "./foot-plant/preparePlantRock";
import { prepareReachable } from "./foot-plant/prepareReachable";
import { support as supportInternal } from "./foot-plant/support";

/**
 * Puts a foot down on a surface and keeps it there over a window: bearing on
 * the ball, the heel, the toe or the whole sole, the sole laid along the
 * surface.
 *
 * Foot-contact locking follows Kovar, Schreiner, Gleicher (2002), "Footskate
 * Cleanup for Motion Capture Editing" (SCA), solved by two-bone leg IK
 * (`guillaumeblanc/ozz-animation` commit `744eb9d99f606eda849acb0b1204f7a3dc20bca1`,
 * `src/animation/runtime/ik_two_bone_job.cc`, `IKTwoBoneJob`, and
 * `samples/two_bone_ik/sample_two_bone_ik.cc`), with per-leg reachability
 * following Unreal `FindPelvisOffsetRangeForLimb`.
 */
export function prepareFootPlant<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const window: ReturnType<typeof forward> = forward(
    context,
    props.end,
    start,
    end,
  );
  if (!window.success) return window;
  if (props.turns !== undefined) {
    const [first, peak, back, last] = props.turns;
    const { side, phases, point } = props;
    if (
      props.target === undefined && props.press === undefined &&
      (point === "ball" || point === "heel") &&
      first?.time === props.start && first.yaw === undefined && first.rise === undefined &&
      peak !== undefined
    ) {
      if (
        props.turns.length === 4 && peak.yaw === undefined && peak.rise !== undefined &&
        back?.rise === peak.rise && back.yaw === undefined &&
        last?.time === props.end && last.yaw === undefined && last.rise === undefined
      )
        return preparePlantRock(context, {
          side, phases, point, start: first.time, peak: peak.time,
          holdEnd: back.time, end: last.time, angle: peak.rise,
        });
      if (
        (props.turns.length === 2 || props.turns.length === 3) &&
        props.end === "end" && peak.yaw !== undefined &&
        back?.yaw === undefined && back?.rise === undefined
      )
        return preparePlantPivot(context, {
          side, phases, point, start: first.time, end: peak.time, yaw: peak.yaw,
          ...(peak.rise === undefined ? {} : { heel: peak.rise }),
          ...(back === undefined ? {} : { back: back.time }),
        });
    }
    return refuseHumanMotion({
      kind: "parameter", axis: "turns", value: props.turns,
      reason: "the plant service supports only a rock or pivot on the entered foot",
      fix: "use the rock or pivot turn sequence",
    }, context.offset + start);
  }
  if (props.target === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "target",
      value: props.target,
      reason: "the plant service requires an explicit support frame",
      fix: "name the support frame under the foot",
    }, context.offset + start);
  const offset: IAutoMovieVector3 = prepareHumanFootOffset(
    context.body,
    props.side,
    props.point ?? "sole",
  )();
  const target: ReturnType<typeof prepareReferenceFrameAt> =
    prepareReferenceFrameAt(context, { target: props.target });
  const opened: ReturnType<typeof target> = target(start);
  if (!opened.success) return opened;
  const opening: IAutoMovieRigidTransform = opened.value;
  const placed: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: AutoMovieCoreVector3.subtract(
      opening.position,
      AutoMovieCoreQuaternion.rotateVector(opening.rotation, offset),
    ),
    rotation: opening.rotation,
  };
  const reachable: ReturnType<ReturnType<typeof prepareReachable>> =
    prepareReachable(context, props.side)(placed.ankle, start);
  if (!reachable.success) return withContactWarnings(reachable, opened);
  const leg: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    context.body,
    props.side,
  );
  const goal: IAutoMovieHumanLimbGoal = leg(
    context.entry.posture,
    placed,
    true,
  );
  const live: boolean = props.track === "live";
  const input: string = `foot.plant ${props.side} ${props.start}-${props.end}`;
  // A live goal is the same goal read in the target's frame at `from`: the
  // ankle at minus the bearing offset, the foot turned as the frame.
  const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalPoint(opening);
  const held: IHumanLimbKey["goal"] = live
    ? {
        ...goal,
        point: local(goal.point),
        bend: local(goal.bend),
        rotation: AutoMovieCoreQuaternion.identity(),
      }
    : { ...goal, rotation: placed.rotation };
  // A foot already bearing on a live site must follow it throughout
  // the approach. If its heading differs, rotate about the bearing in
  // the support frame. Blending the whole leg would release the site.
  const fall: number | undefined = typeof props.fall === "object"
    ? readHumanPhaseSpan(props.phases, props.fall.start, props.fall.end)
    : props.fall;
  const foot: IAutoMovieMotionHumanEntryState.IFoot | undefined =
    live && fall === 0 && start === 0
      ? context.entry.feet[props.side]
      : undefined;
  const bearing: boolean = foot !== undefined &&
    AutoMovieCoreVector3.distance(
      AutoMovieCoreVector3.add(
        foot.ankle,
        AutoMovieCoreQuaternion.rotateVector(foot.rotation, offset),
      ),
      opening.position,
    ) <= AutoMovieCoreFilmTolerance.SITE;
  const influence: ReturnType<typeof props.phases.influence> =
    props.phases.influence({
      start: props.start,
      end: props.end,
      ...(fall === undefined ? {} : { fall }),
    });
  const first: IHumanLimbKey = {
    type: "stop",
    time: start,
    goal: held,
    pose: context.entry.pose,
    ...(live ? { frame: opening } : {}),
  };
  const keys: IHumanLimbKey[] = [first];
  let aligned: ReturnType<typeof target> | undefined;
  if (bearing && foot !== undefined && influence.success && influence.value.rise > 0 &&
      (AutoMovieCoreVector3.distance(foot.ankle, placed.ankle) > AutoMovieCoreFilmTolerance.JUMP ||
       AutoMovieCoreQuaternion.angle(foot.rotation, opening.rotation) >
         (AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI) / 180)) {
    const time: number = start + influence.value.rise;
    aligned = target(time);
    if (!aligned.success)
      return withContactWarnings(aligned, opened, reachable);
    const entry: IAutoMovieHumanLimbGoal = leg(
      context.entry.posture,
      foot,
      true,
    );
    first.goal = {
      ...entry,
      point: local(foot.ankle),
      bend: local(entry.bend),
      rotation: AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(opening.rotation),
        foot.rotation,
      ),
    };
    keys.push({
      type: "stop",
      time,
      goal: held,
      pose: context.entry.pose,
      frame: aligned.value,
    });
  }
  const closed: IAutoMovieResult<IAutoMovieRigidTransform | undefined, IAutoMovieMotionError, null> =
    live ? target(end) : { success: true, value: undefined };
  if (!closed.success)
    return withContactWarnings(closed, opened, reachable, aligned);
  if (!influence.success)
    return withContactWarnings(influence, opened, reachable, aligned, closed);

  keys.push({
    type: "stop",
    time: end,
    goal: held,
    pose: context.entry.pose,
    ...(closed.value === undefined ? {} : { frame: closed.value }),
  });
  const track: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult(
    {
      body: context.body,
      limb: `${props.side}Leg`,
      ...(live ? { input } : {}),
      ...(bearing ? { start, end } : humanInfluenceKeys(influence.value)),
      ...(aligned === undefined ? {} : { pivot: offset }),
      command: "AutoMovieMotionHumanFoot.plant",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys,
    },
  );
  if (!track.success)
    return withContactWarnings(track, opened, reachable, aligned, closed, influence);
  const duration: number = props.phases.end;
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [track.value],
    inputs: live ? [{ name: input, target: props.target }] : [],
    contacts: [
      {
        part: `${props.side}Foot`,
        kind: "plant",
        support: supportInternal(context, props.target),
        start: start / duration,
        end: end / duration,
      },
    ],
  });
  return withContactWarnings(
    { ...track, value },
    opened,
    reachable,
    aligned,
    closed,
    influence,
  );
}
