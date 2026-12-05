import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { stillEquineStanceSupport } from "./stillEquineStanceSupport";

import type { EquineStanceMovesPlanner } from "./EquineStanceMovesPlanner";

/**
 * A run of crow hops: `count` small bucks of `pitch` one after another over
 * the entry, each lifting the hindquarters off the floor and setting them
 * down again with the forehand planted; the horse stands as it began from the
 * last hop on.
 * Parameter body: The prepared solver.
 * Parameter start: The state it starts from.
 * Parameter cue: The crow hops.
 * Parameter plan: The row dispatcher, which plans the single buck a hop
 * repeats.
 * Returns: Its plan.
 */
export function crowHopsEquineStanceMoves<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  start: IEquineStanceRowsState,
  cue: AutoMovieArchetypeEquineStanceCue.ICrowHops,
  plan: EquineStanceMovesPlanner,
): IEquineStanceRowsPlan {
  const hop: IEquineStanceRowsPlan = plan(body, start, {
    ...cue,
    kind: "buck",
  });
  const events: IEquineStanceRowsEvent[] = [];
  const timeOf: (travel: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const { share: eased }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // A buck event at entry time t falls where the buck's share is minimum-jerk(t); each hop reaches that share on its way up and again on its way down, rising events on the first and falling ones on the second, and the run's own entry clock is minimum-jerk too.
  for (let k: number = 0; k < cue.count; ++k)
    for (const event of hop.events) {
      const rise: number =
        Math.asin(
          Math.sqrt(
            eased(event.time),
          ),
        ) / Math.PI;
      events.push({
        label: event.label,
        entry: true,
        time: timeOf((k + (event.entry ? rise : 1 - rise)) / cue.count),
      });
    }

  // The run ends standing as it began; a state of its own, so the exit settles forward instead of replaying the hops.
  const end: IEquineStanceRowsState = { ...start };
  return {
    cue,
    start,
    end,
    keys: Array.from(
      { length: cue.count },
      (_: unknown, k: number): number => (k + 0.5) / cue.count,
    ).concat([1, 2]),
    events,
    goal: (share: number): IEquineBodyPoseGoal =>
      share >= 1
        ? stillEquineStanceSupport(end)
        : hop.goal(Math.sin(Math.PI * share * cue.count) ** 2),
  };
}
