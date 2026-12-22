import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { GaitDraw } from "./GaitDraw";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitManner } from "./IGaitManner";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitStance } from "./IGaitStance";
import type { IGaitStep } from "./IGaitStep";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { STEP_VARIATION } from "./STEP_VARIATION";
import { WHOLE } from "./WHOLE";
import { assembleGait } from "./assembleGait";
import { layDrift } from "./layDrift";
import { meetPath } from "./meetPath";
import { nameFootfalls } from "./nameFootfalls";
import { placeLevel } from "./placeLevel";
import { readKnot } from "./readKnot";
import { resolveFastestGait } from "./resolveFastestGait";
import { resolveGaitSpeed } from "./resolveGaitSpeed";
import { resolveStepLength } from "./resolveStepLength";
import { resolveTurnLimit } from "./resolveTurnLimit";
import { settleSteps } from "./settleSteps";
import { soleHeading } from "./soleHeading";

// A planted leg leans at most 20 degrees to its side, by the walk's contract.
const SIDE_LEAN: number = Math.sin(20 * Math.PI / 180);

// A walk's step width where a style states none, hip heights.
const WIDTH: number = 0.1;

/** A stretch of the follower's own path at one velocity. */
interface IStretch {
  start: number;
  end: number;
  /** Steps taken before it and through it. */
  before: number;
  after: number;
  /** The foot that leads sideways, whose partner closes; none where they pass. */
  leading?: AutoMovieHumanSide;
}

/**
 * Plan the steps of a body that keeps a moving place, from rest to rest.
 *
 * The body walks straight to where it meets the place and then moves with it.
 * People match the speed of the one they follow after their reaction time (Rio,
 * Rhea and Warren 2014, Journal of Vision 14(2):4), so the place given here is
 * already late by it. At each speed the step is the gait's own, and the steps
 * taken are the integral of speed over step length: a slower leader brings
 * fewer steps, a leader at rest none.
 *
 * A foot lands half a step before the body passes it, on the place where the
 * body will be. Where the body moves across its facing, the near foot leads by
 * one step and the other closes.
 *
 * The steps vary about these times and places, so the body never falls behind by
 * what they vary. A limp lands the spared leg late and the other one early.
 *
 * @param props.place The moving place, already offset and late.
 * @param props.seconds The plan's length, by which the body rests at the place.
 *   The plan ends as the body comes to rest when absent.
 * @param props.facing The heading at a second; along the way when absent.
 * @param props.draw What the steps vary by; even steps when absent.
 * @param props.wander A value drawn evenly from [0, 1) for an index, which a drift reads.
 * @returns The plan. A timing refusal names the missing seconds where the body
 *   cannot reach the place or come to rest in time, and the excess speed where
 *   the place outruns the gait.
 */
export function planPursuit(props: {
  entry: IGaitStance;
  body: IGaitBody;
  gait: IGaitManner;
  place: readonly IGaitKnot[];
  seconds?: number;
  facing?: (second: number) => number;
  draw?: GaitDraw;
  wander?: (index: number) => number;
  on?: string;
}): IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null> {
  const { entry, body, gait, place, seconds: agreed, draw, wander, on } = props;
  const { limp, scatter, drift, toeOut = body.toeOut } = gait;
  const seconds: number = agreed ?? Infinity;
  const { hipHeight, spacing } = body;
  const from: IAutoMovieVector3 = V.mean([entry.feet.left.position, entry.feet.right.position]);
  const usual: number = resolveGaitSpeed(gait, hipHeight);
  const fastest: number = resolveFastestGait(gait, hipHeight);
  const beat: number = resolveStepLength(usual, hipHeight, gait.stride ?? 1) / usual;
  function late(missing: number): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.travel", "timing", seconds, "at least " + (seconds + missing) + " seconds",
      "The body needs " + missing + " more seconds to rest at the moving place.");
  }

  /** The steps of a body that sets off at a second. */
  function step(start: number): IAutoMovieResult<IGaitStep[], Registry.IRelative<string>, null> {
    const meeting: { second: number; speed: number } = meetPath({ path: place, from, start, end: seconds, speed: usual });
    if (meeting.speed > fastest)
      return late(V.horizontalDistance(from, readKnot(place)(seconds).position) / fastest - (seconds - start));
    const path: IGaitKnot[] = [{ second: start, position: from, heading: entry.root.heading }];
    for (const knot of [readKnot(place)(meeting.second), ...place])
      if (knot.second > path.at(-1)!.second) path.push(knot);

    const stretches: IStretch[] = [];
    const headings: number[] = [];
    let way: number = entry.root.heading;
    let steps: number = 0;
    for (const [k, knot] of path.slice(1).entries()) {
      const { second, position } = path[k]!;
      const move: IAutoMovieVector3 = V.subtract(knot.position, position);
      const distance: number = Math.hypot(move.x, move.z);
      const speed: number = distance / (knot.second - second);
      if (speed > fastest)
        return motionFailure("motion.travel", "timing", speed, "a place that moves at most " + fastest + " metres per second",
          "The gait cannot keep up with the place it follows.");
      if (distance > 0) way += Math3.shortestDegrees(V.heading(move) - way);
      headings.push(way);
      const faced: number = props.facing?.((second + knot.second) / 2) ?? way;
      const local: IAutoMovieVector3 = Q.rotateVector(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-faced), move);
      const across: number = distance > 0 ? Math.abs(local.x) / distance : 0;
      const along: number = distance > 0 ? Math.abs(local.z) / distance : 1;
      const length: number = resolveStepLength(speed, hipHeight, gait.stride ?? 1);
      const closing: boolean = across * length > spacing;
      // A closing pair of steps makes one advance.
      const advance: number = closing ? Math.min(length, (2 * hipHeight * SIDE_LEAN - spacing) / across,
        LONGEST_STEP * hipHeight / along) / 2 : length;
      const before: number = steps;
      if (distance > 0) steps += distance / advance;
      stretches.push({ start: second, end: knot.second, before, after: steps,
        ...(closing && { leading: local.x > 0 ? "left" : "right" }) });
    }
    const total: number = steps;
    if (total === 0) return { success: true, value: [] };
    const counts: Float64Array = Float64Array.from(stretches, (stretch: IStretch): number => stretch.after);
    const rested: number = Math.max(...stretches.map((stretch: IStretch): number =>
      stretch.after > stretch.before ? stretch.end : start));
    function stretchAt(count: number): number {
      return Math.min(Sorted.searchSorted(counts, count, "left"), stretches.length - 1);
    }
    // When the body has made a number of steps; past the last at the usual beat.
    function when(count: number): number {
      if (count > total) return rested + (count - total) * beat;
      const { start: open, end, before, after } = stretches[stretchAt(count)]!;
      return after > before ? open + (end - open) * (count - before) / (after - before) : open;
    }
    const read: (second: number) => IGaitKnot = readKnot(path);
    let wandered: number = 0;
    const beside: readonly number[] | undefined = drift && wander && layDrift({ count: Math.ceil(total), strides: drift.strides,
      across: drift.across * hipHeight, draw: (): number => wander(wandered++) });
    // How many steps a landing or a place is off its own count. A step lies between
    // two of them, so each deviates by its share over the root of two. They stay
    // within a quarter of what a limp leaves of a step, so the landings keep their order.
    function stray(k: number, deviation: number, part: "period" | "length"): number {
      const most: number = (1 - (limp?.share ?? 0)) / 4;
      return draw ? Math3.clamp(deviation / Math.SQRT2 * draw(k, part), -most, most) : 0;
    }
    const uneven: number = gait.called ? 0 : scatter?.period ?? STEP_VARIATION * (gait.unevenness ?? 1);

    const turned: Record<AutoMovieHumanSide, number> = {
      left: soleHeading(entry.feet.left) - body.toeOut, right: soleHeading(entry.feet.right) + body.toeOut,
    };
    const home: Record<AutoMovieHumanSide, boolean> = { left: false, right: false };
    const taken: IGaitStep[] = [];
    let side: AutoMovieHumanSide = stretches[stretchAt(0.5)]!.leading ??
      (Math3.shortestDegrees(headings[0]! - entry.root.heading) > 0 ? "left" : "right");
    for (let k: number = 1; !home.left || !home.right; ++k) {
      const ahead: number = stretches[stretchAt(Math.min(k, total))]!.leading === side ? k + 1 : k;
      const arrived: boolean = ahead >= total * WHOLE;
      const passes: number = when(arrived ? total : Math.min(total, ahead + stray(k, scatter?.length ?? 0, "length")));
      const along: number = headings[stretchAt(arrived ? total : ahead)]!;
      const goal: number = props.facing?.(passes) ?? along;
      const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
      const rest: number = Math3.shortestDegrees(goal - turned[other]);
      const reach: number = (gait.turn ?? 1) * resolveTurnLimit(rest);
      const heading: number = turned[other] + Math3.clamp(rest, -reach, reach);
      const sign: number = side === "left" ? 1 : -1;
      const width: number = arrived || stretches[stretchAt(Math.min(k, total))]!.leading ? spacing
        : Math.max(0, (gait.width ?? WIDTH) + (scatter && draw ? Math.SQRT2 * scatter.width * draw(k, "width") : 0)) * hipHeight;
      const at: IAutoMovieVector3 = V.addScaled(read(passes).position, V.fromHeading(along + 90), arrived ? 0 : beside?.[ahead] ?? 0);
      const limped: number = !limp ? 0 : side === limp.side ? limp.share / 2 : -limp.share / 2;
      const land: number = when(k - 0.5 + limped + stray(k, uneven, "period"));
      const previous: IGaitStep | undefined = taken.at(-1);
      // A slow place lengthens the double support, never the swing.
      const period: number = Math.min(beat, previous ? land - previous.land : Infinity);
      taken.push({
        side, land, leave: land - period * (previous ? gait.swing : Math.min(gait.swing, 1)),
        place: {
          position: placeLevel(at, heading, { x: sign * width / 2, y: 0, z: 0 }).position,
          rotation: placeLevel(at, heading + sign * (arrived ? body.toeOut : toeOut), at).rotation,
        },
      });
      turned[side] = heading;
      home[side] = arrived && Math.abs(Math3.shortestDegrees(goal - heading)) <= 1e-9;
      side = other;
    }
    return { success: true, value: taken };
  }

  function finalHeading(steps: readonly IGaitStep[]): number {
    const last: IGaitStep = steps.at(-1)!;
    return soleHeading(last.place) - (last.side === "left" ? body.toeOut : -body.toeOut);
  }
  function settle(steps: readonly IGaitStep[]): { first: number; last: number } {
    const { leave } = steps[0]!;
    const settled: { steps: IGaitStep[]; seconds: number } = settleSteps({
      entry, body, heading: finalHeading(steps),
      steps: steps.map((one: IGaitStep): IGaitStep => ({ ...one, leave: one.leave - leave, land: one.land - leave })),
    });
    return { first: settled.steps[0]!.leave, last: settled.seconds - settled.steps.at(-1)!.land };
  }
  const early: IAutoMovieResult<IGaitStep[], Registry.IRelative<string>, null> = step(0);
  if (!early.success) return early;
  if (!early.value.length)
    return { success: true, value: assembleGait({
      entry, body, steps: [], seconds: agreed ?? 0, events: [], ...(on !== undefined && { on }) }) };
  // The body sets off once its first weight shift lets the first foot go.
  const result: IAutoMovieResult<IGaitStep[], Registry.IRelative<string>, null> =
    step(Math.max(0, settle(early.value).first - early.value[0]!.leave));
  if (!result.success) return result;
  const steps: IGaitStep[] = result.value;
  const end: number = steps.at(-1)!.land + settle(steps).last;
  if (end > seconds) return late(end - seconds);
  return { success: true, value: assembleGait({
    entry, body, steps, seconds: agreed ?? end, events: nameFootfalls(steps),
    arrival: { heading: finalHeading(steps), root: body.root }, ...(on !== undefined && { on }),
  }) };
}
