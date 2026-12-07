import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanGap } from "../approach-placement/humanGap";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { WALK_APPROACH_CLEARANCE } from "./WALK_APPROACH_CLEARANCE";
import { WALK_APPROACH_HORIZON } from "./WALK_APPROACH_HORIZON";
import { WALK_APPROACH_LAG } from "./WALK_APPROACH_LAG";
import { WALK_APPROACH_REST_MOVE } from "./WALK_APPROACH_REST_MOVE";
import { WALK_APPROACH_REST_STEP } from "./WALK_APPROACH_REST_STEP";
import { WALK_APPROACH_REST_TURN } from "./WALK_APPROACH_REST_TURN";
import { planWalkApproachTo as to } from "./planWalkApproachTo";
import { planWalkApproachTurnBetween as turnBetween } from "./planWalkApproachTurnBetween";
import { prepareWalkStation } from "./prepareWalkStation";
import { walkDelayed } from "./walkDelayed";

/**
 * Plan an approach: the stop point from the gap, waypoints round the people
 * to avoid, and the walk law's plan to that stop, corrected once by where the
 * arriving sternum actually lands.
 * @param context The action's context.
 * @returns The walk's plan to the stop point.
 * When the target is already nearer than the gap, a
 * side or tracking is asked of a target that is not a person, or a tracked
 * person is composed after this performer.
 */
export function planWalkApproach(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanApproach.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const target: IAutoMovieMotionTarget = context.params.target;
  const aimed: IAutoMovieMotionHumanApproach.IAim = context.prepareAim(
    target,
  )(context.offset);
  if (context.params.track === undefined || context.params.track === false)
    return to(
      context,
      target.kind === "person"
        ? context.performer(target.subject).body.measure
        : context.body.measure,
      aimed,
    );
  if (target.kind !== "person")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "track",
      value: true,
      reason: `only a person is followed where they go; this target is a ${target.kind}`,
      fix: "leave track out for a target that is not a person",
    });

  // Where and when the person comes to rest: their placed root is read ahead every `REST_STEP` over the horizon, and the last instant it moved or turned is kept.
  const leader: IAutoMovieMotionHumanPerformerReader = context.performer(
    target.subject,
  );
  const began: IAutoMovieMotionHumanActionContext.IRoot = leader.root(
    context.offset,
  );
  let rests: number = context.offset;
  const scanned: Map<number, IAutoMovieMotionHumanActionContext.IRoot> =
    new Map([[context.offset, began]]);
  let last: IAutoMovieMotionHumanActionContext.IRoot = began;
  for (let ahead: number = WALK_APPROACH_REST_STEP; ahead <= WALK_APPROACH_HORIZON; ahead += WALK_APPROACH_REST_STEP) {
    const t: number = context.offset + ahead;
    const next: IAutoMovieMotionHumanActionContext.IRoot = leader.root(t);
    if (
      Math.hypot(
        next.position.x - last.position.x,
        next.position.z - last.position.z,
      ) > WALK_APPROACH_REST_MOVE ||
      Math.abs(turnBetween(last.yaw, next.yaw)) > WALK_APPROACH_REST_TURN
    )
      rests = t;
    scanned.set(t, next);
    last = next;
  }

  // The target as it will be then: carried with the person's root and
  // turned about it by the root's turn, so a region ahead of the root
  // stays ahead of them however they face.
  const turned: number = turnBetween(began.yaw, last.yaw);
  const there: IAutoMovieMotionHumanApproach.IAim = {
    point: prepareHumanFramePoint({ origin: last.position, yaw: turned })(
      AutoMovieEngineVector3.subtract(aimed.point, began.position),
    ),
    normal: prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: turned,
    })(aimed.normal),
  };

  // Where the person's way bends, the walk goes by the places they passed, so it takes their turns instead of cutting across them: four of their places evenly spaced in time, kept when the way leaves the straight line by more than `BEND` and the place is not within `BEND` of either end.
  function leaderPoint(t: number): IAutoMovieVector3 {
    return (scanned.get(t) ?? leader.root(t)).position;
  }
  const passed: IAutoMovieVector3[] = [1, 2, 3, 4].map(
    (k: number): IAutoMovieVector3 =>
      leaderPoint(context.offset + (k / 5) * (rests - context.offset)),
  );
  const line: number = Math.hypot(
    last.position.x - began.position.x,
    last.position.z - began.position.z,
  );
  function off(p: IAutoMovieVector3): number {
    return line < 1e-6
      ? Math.hypot(p.x - began.position.x, p.z - began.position.z)
      : Math.abs(
          (p.x - began.position.x) * (last.position.z - began.position.z) -
            (p.z - began.position.z) * (last.position.x - began.position.x),
        ) / line;
  }
  const here: IAutoMovieVector3 = context.entry.posture.root;
  const bent: boolean = passed.some(
    (p: IAutoMovieVector3): boolean => off(p) > WALK_APPROACH_CLEARANCE,
  );

  // A place within `BEND` of where the follower stops, the requested gap
  // short of the person, is dropped: the walk's own last leg reaches it.
  const gap: number = humanGap(
    context.params.at ?? "personal",
    context.body.measure,
    leader.body.measure,
  );
  const path: IAutoMovieVector3[] = !bent
    ? []
    : passed
        .filter(
          (p: IAutoMovieVector3): boolean =>
            Math.hypot(p.x - here.x, p.z - here.z) > WALK_APPROACH_CLEARANCE &&
            Math.hypot(p.x - last.position.x, p.z - last.position.z) >
              WALK_APPROACH_CLEARANCE + gap,
        )
        .map((p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, y: 0 }));

  // The walk there, begun late enough to arrive `LAG` after the person has stopped, so it never gets ahead of them on their own line.
  const walked: IAutoMovieMotionHumanActionPlan = to(
    context,
    leader.body.measure,
    there,
    path,
  );
  if (context.params.track === "pace")
    return prepareWalkStation(
      walked,
      leaderPoint,
      context.offset,
      rests,
    );
  const wait: number = Math.max(
    0,
    rests + WALK_APPROACH_LAG - context.offset - walked.end,
  );
  return wait < 1e-6 ? walked : walkDelayed(walked, wait);
}
