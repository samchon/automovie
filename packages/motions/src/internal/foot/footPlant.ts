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

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareLiveHumanLegGoal as prepareHumanLegGoal } from "../pool-transitions/prepareLiveHumanLegGoal";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { forward } from "./forward";
import { prepareReachable } from "./prepareReachable";
import { support as supportInternal } from "./support";

/**
 * Puts a foot down on a surface and keeps it there over a window: bearing on
 * the ball, the heel, the toe or the whole sole, the sole laid along the
 * surface.
 */
export function footPlant<Instant extends string>(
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
  const offset: IAutoMovieVector3 = prepareHumanFootOffset(
    context.body,
    props.side,
    props.point ?? "sole",
  )();
  const target: ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt> =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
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
  const fall: number | undefined = props.fall;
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
