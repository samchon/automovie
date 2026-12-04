import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGroupDance,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionClockInstant,
} from "@automovie/interface";

import type { IGroupDanceCount } from "./IGroupDanceCount";
import { countGroupDanceBeats } from "./countGroupDanceBeats";
import { prepareDanceBeats } from "./prepareDanceBeats";
import { DANCE_BPM } from "./DANCE_BPM";
import { groupDanceLineTrajectory } from "./groupDanceLineTrajectory";
import { groupDanceCircleTrajectory } from "./groupDanceCircleTrajectory";
import { groupDanceCongaTrajectory } from "./groupDanceCongaTrajectory";
import { prepareDanceFootworkFeet } from "./prepareDanceFootworkFeet";
import { danceFootworkCompose } from "./danceFootworkCompose";
import { danceFootworkOver } from "./danceFootworkOver";
import { GROUP_DANCE_CROUCH } from "./GROUP_DANCE_CROUCH";

/**
 * Plan one member of a line, circle or conga dance.
 *
 * One repeat takes four beats in conga and eight in line or circle. The
 * member's `beat1` onward and `relax` share one seeded shift, bounded by
 * `vary` seconds and the room before the first beat. Joined circle hands
 * follow the shared score.
 *
 * @param context The member, figure, cue track and named neighbours.
 * @returns The member's plan with foot and partner contacts.
 * @throws {AutoMovieMotionHumanRefusal} For inadmissible beat timing,
 *   repeats or variation, or unreachable figure and partner geometry.
 */
export function planGroupDance(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroupDance.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanGroupDance.IParams = context.params;
  const { repeats, vary, counts }: IGroupDanceCount = countGroupDanceBeats(p);
  const shared: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
    context,
    p.bpm ?? DANCE_BPM,
    counts,
    p.lock,
  );
  const draw: number = 2 * context.random("groupDance").float(0) - 1;
  const offset: number = draw * (draw < 0 ? Math.min(vary, shared.lead) : vary);
  const beats: IAutoMovieMotionHumanDanceBeats = {
    ...shared,
    lead: shared.lead + offset,
    at: (k: number): number => shared.at(k) + offset,
  };
  const built: IAutoMovieMotionHumanDanceTrajectory =
    p.kind === "line"
      ? groupDanceLineTrajectory(context.body, context.entry, beats, repeats)
      : p.kind === "circle"
        ? groupDanceCircleTrajectory(context, beats, shared)
        : groupDanceCongaTrajectory(context, beats, repeats);
  const trajectory: IAutoMovieMotionHumanDanceTrajectory = {
    ...built,
    instants: [
      ...built.instants,
      ...Array.from(
        { length: beats.count },
        (_: unknown, i: number): IAutoMovieMotionClockInstant => ({
          name: `beat${i + 1}`,
          time: beats.at(i + 1),
        }),
      ),
      { name: "relax", time: beats.at(beats.count) },
    ],
  };
  const support = { kind: "ground" } as const;
  const feet = prepareDanceFootworkFeet(context.body, trajectory, support);
  return danceFootworkCompose(
    context.body,
    context.entry.posture,
    {
      ...trajectory,
      hips: danceFootworkOver(
        context.body,
        context.entry,
        trajectory.yaw,
        feet,
        GROUP_DANCE_CROUCH * context.body.measure.stature,
      ),
    },
    support,
    feet,
  );
}
