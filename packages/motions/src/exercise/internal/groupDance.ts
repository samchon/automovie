import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanGroupDance,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { DanceFootwork } from "./DanceFootwork";
import { dance } from "./dance";
import { groupDanceCircle } from "./groupDanceCircle";
import { groupDanceConga } from "./groupDanceConga";
import { groupDanceLine } from "./groupDanceLine";
import { prepareDanceBeats } from "./prepareDanceBeats";

/*
 * Social group dances on one shared beat: the line dance (`groupDanceLine`),
 * the circle dance (`groupDanceCircle`) and the conga (`groupDanceConga`).
 * Every member runs this law with the same tempo or cue track, so their beats
 * coincide; each member's beats are then moved by one offset drawn from its own
 * seed within `vary`, so steps fall within that band of the shared beat and no
 * two members move alike. Joined hands read the shared beat, not the member's,
 * so both hands of a pair name the same point. The hips ride over the feet,
 * `CROUCH` of the stature low.
 *
 * Events: `beat{k}` on the member's own beats, `relax`.
 */
export namespace groupDance {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionKey = "groupDance";

  /*
   * Cancel table: from the last beat, into standing, walking or another dance.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "fromRelax", blend: "smooth" },
        { target: "groupDance", window: "fromRelax", blend: "smooth" },
        { target: "dance", window: "fromRelax", blend: "smooth" },
        { target: "walk", window: "fromRelax", blend: "smooth" },
      ],
    });

  /*
   * How low the hips ride on soft knees, a share of the stature (provisional).
   */
  export const CROUCH: number = 0.02;

  /*
   * A group dance's repeats, timing variation and counts.
   */
  export interface ICount {
    /*
     * The whole repeats, one by default.
     */
    repeats: number;

    /*
     * The greatest per-dancer offset, seconds, 0.02 by default.
     */
    vary: number;

    /*
     * The beats: four a conga repeat, eight a line or circle repeat.
     */
    counts: number;
  }

  /*
   * Count a group dance.
   * Parameter p: The kind, the repeats and the variation.
   * Returns: The count.
   * When the repeats are no whole number or the
   * variation is negative.
   */
  export function count(
    p: Pick<
      IAutoMovieMotionHumanGroupDance.IParams,
      "kind" | "repeats" | "vary"
    >,
  ): ICount {
    const repeats: number = AutoMovieMotionHumanRefusal.Bound.whole(
      "repeats",
      p.repeats ?? 1,
    );
    const vary: number = p.vary ?? 0.02;
    AutoMovieMotionHumanRefusal.Bound.least("vary", vary, 0, "s");
    return { repeats, vary, counts: (p.kind === "conga" ? 4 : 8) * repeats };
  }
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
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroupDance.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanGroupDance.IParams = context.params;
    const { repeats, vary, counts }: groupDance.ICount = count(p);
    const shared: IAutoMovieMotionHumanDanceBeats = prepareDanceBeats(
      context,
      p.bpm ?? dance.BPM,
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
        ? groupDanceLine.trajectory(context.body, context.entry, beats, repeats)
        : p.kind === "circle"
          ? groupDanceCircle.trajectory(context, beats, shared)
          : groupDanceConga.trajectory(context, beats, repeats);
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
    const feet = DanceFootwork.prepareFeet(context.body, trajectory, support);
    return DanceFootwork.compose(
      context.body,
      context.entry.posture,
      {
        ...trajectory,
        hips: DanceFootwork.over(
          context.body,
          context.entry,
          trajectory.yaw,
          feet,
          CROUCH * context.body.measure.stature,
        ),
      },
      support,
      feet,
    );
  }
}
