import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { AutoMovieArchetypeEquineStanceCue } from "../../../animals/AutoMovieArchetypeEquineStanceCue";
import * as EquineBodyPose from "../../equine-body-placement/EquineBodyPose";
import type * as EquineStanceRows from "../EquineStanceRows";
import * as EquineStanceSupport from "../EquineStanceSupport";

import type { Planner } from "./Planner";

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
export function crowHops<Id extends string, D extends string>(
  body: EquineBodyPose.IPrepared<Id, D>,
  start: EquineStanceRows.IState,
  cue: AutoMovieArchetypeEquineStanceCue.ICrowHops,
  plan: Planner,
): EquineStanceRows.IPlan {
  const hop: EquineStanceRows.IPlan = plan(body, start, {
    ...cue,
    kind: "buck",
  });
  const events: EquineStanceRows.IEvent[] = [];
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
  const end: EquineStanceRows.IState = { ...start };
  return {
    cue,
    start,
    end,
    keys: Array.from(
      { length: cue.count },
      (_: unknown, k: number): number => (k + 0.5) / cue.count,
    ).concat([1, 2]),
    events,
    goal: (share: number): EquineBodyPose.IGoal =>
      share >= 1
        ? EquineStanceSupport.still(end)
        : hop.goal(Math.sin(Math.PI * share * cue.count) ** 2),
  };
}
