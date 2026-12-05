import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { IQuadrupedTimedRouteRoute } from "./IQuadrupedTimedRouteRoute";

import type { IQuadrupedTimedCuesCue } from "./IQuadrupedTimedCuesCue";

/**
 * Split a timed route's one leg at its cues' distances, naming each cued
 * leg's gait and lead.
 * Parameter route: The route `QuadrupedTimedRoute.of` read from the plan.
 * Parameter cues: The requests.
 * Parameter archetype: The archetype's name, for a refusal.
 * Returns: The route with one leg per cued or uncued stretch, and its leg
 * spans with each stretch's fastest speed.
 * For a cue that is empty,
 * runs backward or overlaps the one before.
 */
export function splitQuadrupedTimedCues(
  route: IQuadrupedTimedRouteRoute,
  cues: readonly IQuadrupedTimedCuesCue[],
  archetype: string,
): IQuadrupedTimedRouteRoute {
  const plan: AutoMovieArchetypeTrajectory.IPlan = route.plan;
  const cuts: ICut[] = [];
  let last: number = -Infinity;
  for (const cue of cues) {
    if (cue.to <= cue.from || cue.from < last)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype,
        axis: "trajectory",
        value: cue.from,
        feasible: null,
        reason: `the ${cue.gait} cue from ${cue.from} s to ${cue.to} s is empty, runs backward or overlaps the cue before it`,
        fix: "Give each cue a later end than its start, in order, without overlap.",
      });
    last = cue.to;
    cuts.push({
      from: distance(plan, cue.from),
      to: distance(plan, cue.to),
      cue,
    });
  }
  const legs: AutoMovieArchetypeQuadruped.IRideLeg[] = [];
  const spans: AutoMovieArchetypeTrajectory.IPlan["legSpans"][number][] = [];
  let at: number = 0;
  function add(to: number, cue?: IQuadrupedTimedCuesCue): void {
    if (to <= at) return;
    legs.push({
      kind: "straight",
      length: to - at,
      ...(cue === undefined ? {} : { gait: cue.gait }),
      ...(cue?.lead === undefined ? {} : { lead: cue.lead }),
    });
    spans.push({ from: at, span: to - at, fastest: fastest(plan, at, to) });
    at = to;
  }
  for (const cut of cuts) {
    add(cut.from);
    add(cut.to, cut.cue);
  }
  add(plan.length);
  return {
    ...route,
    plan: { ...plan, legSpans: spans },
    trajectory: { ...route.trajectory, legs },
  };
}

/**
 * A cue at its plan distances.
 */
interface ICut {
  /**
   * Distance where it begins, metres.
   */
  from: number;
  /**
   * Distance where it ends, metres.
   */
  to: number;
  /**
   * The cue.
   */
  cue: IQuadrupedTimedCuesCue;
}

/**
 * The plan's distance at a film second, within its length.
 */
function distance(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  seconds: number,
): number {
  return Math.max(0, Math.min(plan.length, plan.at(seconds).distance));
}

/**
 * The fastest speed over a stretch of the plan, scanned every 10 ms.
 */
function fastest(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  from: number,
  to: number,
): number {
  const end: number = plan.when(to);
  let top: number = 0;
  for (let s: number = plan.when(from); s < end; s += 0.01)
    top = Math.max(top, plan.at(s).speed);
  return Math.max(top, plan.at(end).speed, 1e-9);
}
