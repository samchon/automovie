import type { IClosure } from "./IClosure";
import { findDeadCentre } from "./findDeadCentre";

/**
 * Follow one joint of a closed loop over the range of the other one, from rest to both ends.
 *
 * Each step starts where the one before points, so the followed joint stays on the side on which
 * it rests. The straight way between two rows leaves the loop open by the square of the step, so
 * what one step leaves open tells how long the next one, or a second trial, may be. Where a step
 * finds no place that closes the loop, the dead centre ahead is solved for itself and becomes the
 * last row of that side. A side also ends where steps of any length fail.
 */
export function closureRows(loop: IClosure): IClosure.IResult {
  const { miss, ends, within, met, most, probe, maxStep } = loop;
  const drivenDiff: number = miss(probe, 0) - miss(-probe, 0);
  const driven: number = Math.abs(drivenDiff);
  const restDiff: number = miss(0, probe) - miss(0, -probe);
  if (Math.abs(restDiff) <= Math.max(driven * REST_RANK, 2 * met))
    return { rows: [[0, 0]], stops: [0] };
  const rows: IClosure.Row[] = [];
  const stops: number[] = [];
  const resting: number = restDiff / (2 * probe);
  const restTangent: number = -drivenDiff / restDiff;
  const accept: number = within * ACCEPT_SHARE;
  for (const [side, end] of ends.entries()) {
    const way: IClosure.Row[] = [[0, 0]];
    let stationCount: number = STEPS;
    if (maxStep !== undefined && maxStep > 0) {
      while (Math.abs(end) / stationCount > maxStep && stationCount < 0x1000_0000)
        stationCount *= 2;
    }
    const longest: number = Math.abs(end) / stationCount;
    let step: number = longest > 0 ? longest : Math.abs(end);
    let slope: number = resting;
    let dead: IClosure.Row | null = null;
    for (let i: number = 1; end !== 0 && i <= stationCount; ++i) {
      const station: number = i === stationCount ? end : end * (i / stationCount);
      if (station === way.at(-1)![0]) continue;
      while (way.at(-1)![0] !== (dead ? dead[0] : station)) {
        const from: IClosure.Row = way.at(-1)!;
        const last: IClosure.Row | undefined = way.at(-2);
        const target: number = dead ? dead[0] : station;
        const left: number = target - from[0];
        const absLeft: number = Math.abs(left);
        const parts: number =
          step > 0 && absLeft > step ? Math.ceil(absLeft / step) : 1;
        const tried: number = absLeft / parts;
        const goal: number = parts > 1 ? from[0] + left / parts : target;
        if (goal === from[0]) {
          dead = from;
          break;
        }
        const rate: number = last ? (from[1] - last[1]) / (from[0] - last[0]) : 0;
        const found: ISettled | null = parts === 1 && dead
          ? { followed: dead[1], slope }
          : settle(goal, from[1] + rate * (goal - from[0]), slope);
        let open: number | null =
          found !== null && Math.abs(found.followed - from[1]) <= most
            ? openBetween(from, [goal, found.followed])
            : null;
        // On the first step from rest, check the already-measured rest tangent against the chord
        // slope (zero extra probes) so a harmonic oscillation cannot alias across a coarse span.
        if (open !== null && found !== null && from[0] === 0 && goal !== 0) {
          const chordSlope: number = (found.followed - from[1]) / goal;
          const tangentMiss: number =
            0.25 * Math.abs(restTangent - chordSlope) * Math.abs(resting) * Math.abs(goal);
          if (tangentMiss > 2 * accept && tangentMiss > open) open = tangentMiss;
        }
        if (found !== null && open !== null && open <= accept) {
          way.push([goal, found.followed]);
          ({ slope } = found);
          const grown: number = tried * stretchOf(open);
          step = longest > 0
            ? Math.min(longest, parts === 1 && tried < step ? Math.max(step, grown) : grown)
            : Math.abs(end);
          continue;
        }
        if (open === null && !dead) {
          dead = findDeadCentre(loop, from, goal);
          if (dead) continue;
        }
        step = tried * (open === null ? 0.5 : stretchOf(open));
        if (step <= longest * LEAST || from[0] + Math.sign(left) * step === from[0]) {
          dead = from;
          break;
        }
      }
      if (dead) break;
    }
    if (dead) stops.push(way.at(-1)![0]);
    if (side) rows.push(...way.slice(1));
    else rows.push(...way.reverse());
  }
  return { rows, stops };

  /** How many times as long a step may be that leaves the loop open by just less than `accept`. */
  function stretchOf(open: number): number {
    return Math.min(2, Math.max(0.1, 0.9 * Math.sqrt(accept / open)));
  }

  /** The most that the loop opens on the straight way between two rows. */
  function openBetween([from, start]: IClosure.Row, [to, end]: IClosure.Row): number {
    return Math.max(...PROBES.map((part) =>
      Math.abs(miss(from + part * (to - from), start + part * (end - start)))));
  }

  /** How the distance changes with the followed joint. */
  function slopeAt(driver: number, followed: number): number {
    const { probe } = loop;
    return (miss(driver, followed + probe) - miss(driver, followed - probe)) / (2 * probe);
  }

  /**
   * Where the followed joint closes the loop, or null where the search does not close in.
   *
   * The secant of the last two readings aims each step, first the slope at the row before. The
   * slope is read at the place itself only where that one does not close in.
   */
  function settle(driver: number, near: number, before: number): ISettled | null {
    if (loop.solve) {
      const followed: number | null = loop.solve(driver);
      return followed === null ? null : { followed, slope: before };
    }
    let followed: number = near;
    let slope: number = before;
    let wrong: number = miss(driver, followed);
    let read: boolean = false;
    for (let round: number = 0; ; ++round) {
      if (Math.abs(wrong) <= met) return { followed, slope };
      if (round === ROUNDS) return null;
      const next: number = followed - wrong / slope;
      const left: number = miss(driver, next);
      if (Math.abs(left) < Math.abs(wrong)) {
        slope = (left - wrong) / (next - followed);
        [followed, wrong, read] = [next, left, false];
      } else if (read) return null;
      else [slope, read] = [slopeAt(driver, followed), true];
    }
  }
}

/** A place that closes the loop, and how the distance changes with the followed joint there. */
interface ISettled {
  readonly followed: number;
  readonly slope: number;
}

/** Minimum power-of-two station spans from rest to one end (retains exact dyadic knots like end/2). */
const STEPS: number = 8;

/** Readings after which a search does not close in. */
const ROUNDS: number = 32;

/**
 * Interior probe fractions per span: midpoint (quadratic peak) plus irrational Gauss-Legendre
 * nodes `0.5 ± 1/(2*sqrt(3))` (exact cubic error extrema, immune to rational harmonic aliasing).
 */
const PROBES: readonly number[] = [
  0.5 - 1 / (2 * Math.sqrt(3)),
  0.5,
  0.5 + 1 / (2 * Math.sqrt(3)),
];

/** Safety factor on interior probe residuals so continuous error between probes stays <= within. */
const ACCEPT_SHARE: number = 0.9;

/** Share of the longest step below which a side ends, since no step from there closes the loop. */
const LEAST: number = 1 / 1_099_511_627_776;

/** The part of the driving joint's effect below which the followed joint rests at a dead centre. */
const REST_RANK: number = 1e-6;
