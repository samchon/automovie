import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedParted,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { movesLink } from "../frame-owners/movesLink";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { lengthOf } from "../least-work/lengthOf";
import { movingBodies } from "../least-work/movingBodies";
import { addressKey } from "../staging-reading/addressKey";
import type { ISeam } from "./ISeam";
import type { ReadMotion } from "./ReadMotion";
import type { ReportFinding } from "./ReportFinding";
import { SEAM_ROUNDING } from "./SEAM_ROUNDING";
import { compareSides } from "./compareSides";
import { isStill } from "./isStill";
import { joltedBodies } from "./joltedBodies";
import { unrollCurve } from "./unrollCurve";

/**
 * Test that nothing jumps where no event of the same second says so.
 *
 * A value may jump at a change of its body alone, and a rate at each event that names
 * the body or at a blow that reaches it, by `joltedBodies`. A body that passes from one holder to another is compared in the world, so
 * its new holder may change its rate and never its place. The same holds for a link where it
 * comes off, whose curves are a root of their own from then on. A rate that differs by less than
 * the tolerance of its value for each second does not jump, as in the check of a movement.
 * An impact is a knot of everything that moves in its bodies, because a contact in the
 * middle of a smooth piece would have no effect.
 */
export function checkSeams(
  { bodies, staging: { tolerance }, statements = [] }: Pick<IAutoMovieResolvedStaging, "bodies" | "staging"> & Partial<Pick<IAutoMovieResolvedStaging, "statements">>,
  motion: IAutoMovieStagedMotion,
  events: readonly IAutoMovieStagedEvent[],
  read: ReadMotion,
  report: ReportFinding,
): void {
  const abruptAdditions: Map<
    string,
    { readonly roots: Set<number>; readonly coordinates: Map<number, Set<number>> }
  > = new Map();
  for (const resolved of statements) {
    if (resolved.statement.type !== "addition" || resolved.statement.ramp !== 0)
      continue;
    const key: string = addressKey(resolved.address);
    const roots: Set<number> = new Set();
    const coordinates: Map<number, Set<number>> = new Map();
    const addCoord = (bodyNumber: number, index: number): void => {
      let set: Set<number> | undefined = coordinates.get(bodyNumber);
      if (set === undefined) {
        set = new Set();
        coordinates.set(bodyNumber, set);
      }
      set.add(index);
    };
    let coordIndex: number = 0;
    let frameIndex: number = 0;
    for (const on of resolved.statement.on) {
      if (on.type === "coordinate") {
        const use = resolved.coordinates[coordIndex++];
        if (use !== undefined)
          for (const index of use.coordinates) addCoord(use.body, index);
        continue;
      }
      const target = resolved.frames[2 * frameIndex];
      ++frameIndex;
      if (target === undefined) continue;
      const rigid = rigidFrame(target);
      if (rigid !== null && rigid.body >= 0) {
        const bodyEntry = bodies[rigid.body];
        if (bodyEntry === undefined) continue;
        if (!bodyEntry.fixed) roots.add(rigid.body);
        const moved: Set<number> = new Set();
        for (let c: number = 0; c < bodyEntry.rig.coordinates.length; ++c) {
          if (!movesLink(bodyEntry.rig, c, rigid.link)) continue;
          moved.add(c);
          addCoord(rigid.body, c);
        }
        // Include coordinates coupled to any moved coordinate on the target chain.
        let grew: boolean = moved.size > 0;
        while (grew) {
          grew = false;
          for (const coupling of bodyEntry.rig.couplings) {
            const tied: readonly number[] = couplingCoordinates(
              bodyEntry.rig,
              coupling,
            );
            if (!tied.some((c) => moved.has(c))) continue;
            for (const c of tied) {
              if (!moved.has(c)) {
                moved.add(c);
                addCoord(rigid.body, c);
                grew = true;
              }
            }
          }
        }
      } else {
        for (const b of bodiesOfFrame(target)) {
          const bodyEntry = bodies[b];
          if (bodyEntry === undefined) continue;
          if (!bodyEntry.fixed) roots.add(b);
          for (let c: number = 0; c < bodyEntry.rig.coordinates.length; ++c)
            addCoord(b, c);
        }
      }
    }
    abruptAdditions.set(key, { roots, coordinates });
  }
  const abruptAllows = (
    event: IAutoMovieStagedEvent,
    bodyNumber: number,
    channel: IChannel,
  ): boolean => {
    if (event.kind !== "begin" && event.kind !== "end") return false;
    const entry = abruptAdditions.get(addressKey(event.statement));
    if (entry === undefined) return false;
    return channel.kind === "root"
      ? entry.roots.has(bodyNumber)
      : entry.coordinates.get(bodyNumber)?.has(channel.index) === true;
  };
  const curveHasRateJump = (
    written: IAutoMovieStagedCurve,
    second: number,
  ): boolean => {
    const curve: IAutoMovieStagedCurve = unrollCurve(written);
    const knot: number = curve.times.indexOf(second);
    if (knot <= 0 || knot >= curve.times.length - 1) return false;
    const left: compareSides.IPiece = {
      coefficients: curve.coefficients,
      first: 4 * curve.width * (knot - 1),
      seconds: curve.times[knot]! - curve.times[knot - 1]!,
    };
    const right: compareSides.IPiece = {
      coefficients: curve.coefficients,
      first: 4 * curve.width * knot,
      seconds: curve.times[knot + 1]! - curve.times[knot]!,
    };
    const apart = compareSides(curve.width, left, right);
    return apart.rate > apart.rateSpan;
  };
  const rootHasImpactKnot = (bodyNumber: number, second: number): boolean => {
    const body = motion.bodies[bodyNumber];
    if (body === undefined) return false;
    for (const placement of body.placements) {
      if (second < placement.interval.start || second > placement.interval.end)
        continue;
      if (
        curveHasRateJump(motion.curves[placement.place]!, second) ||
        curveHasRateJump(motion.curves[placement.attitude]!, second)
      )
        return true;
    }
    return false;
  };
  const pushes: ReadonlySet<string> = new Set(statements.flatMap(({ address, statement }) =>
    (statement.type === "influence" && statement.law.type === "impulse" ? [addressKey(address)] : [])));
  const jolted: Map<number, ReadonlySet<number>> = new Map();
  const joltedAt = (second: number): ReadonlySet<number> => {
    let reached: ReadonlySet<number> | undefined = jolted.get(second);
    if (reached === undefined) {
      reached = joltedBodies(
        events.filter((event) => event.second === second &&
          (event.kind === "impact" || (event.kind === "begin" && pushes.has(addressKey(event.statement)))))
          .flatMap((event) => Array.from(event.bodies)),
        motion.relations.filter(({ interval }) => interval.start <= second && second <= interval.end)
          .map(({ a, b }) => [...movingBodies(a), ...movingBodies(b)]),
        (body) => bodies[body]?.fixed === true,
      );
      jolted.set(second, reached);
    }
    return reached;
  };
  for (
    const [number, { id, rig, exists, coordinates, placements, parted = [] }] of
    motion.bodies.entries()
  ) {
    const own: readonly IAutoMovieStagedEvent[] = events.filter((event) =>
      event.bodies.includes(number),
    );
    /** @param near Greatest difference of two rates that are one, in their unit. */
    const judge = (
      { second, what, value, rate, valueSpan, rateSpan, sides }: ISeam,
      near: number,
      channel: IChannel,
    ): void => {
      const here: readonly IAutoMovieStagedEvent[] = own.filter(
        (event) => event.second === second,
      );
      const stays: boolean = value <= valueSpan ||
        here.some(
          (event) =>
            event.kind === "change" || abruptAllows(event, number, channel),
        );
      const flows: boolean = rate <= Math.max(rateSpan, near) ||
        here.some((
        event,
      ) => event.kind !== "instant") || joltedAt(second).has(number);
      if (stays && flows) return;
      report({
        kind: "conflict", segments: ["bodies", number], value: [second, ...sides],
        expected: `An event of ${id} at ${second} s that explains the jump, or none`,
        reason: `${stays ? "The rate" : "The value"} of ${what} of ${id} jumps by ${stays ? rate : value} at ${second} s, where ${
          here.length ? `only ${here.map((event) => `${event.kind} of ${event.statement.path.join("/")}`).join(", ")} is` : "nothing is"} stated.`,
        fix: stays ? "State what stops, strikes or lets go of the body there, or join both movements smoothly." : "Begin the later movement where the earlier one ends.",
      });
    };
    const impactEvents: readonly IAutoMovieStagedEvent[] = own.filter(
      (event) => event.kind === "impact",
    );
    const bodyFixed: boolean = bodies[number]?.fixed === true;
    // In a curve that comes again each pass has knots of its own, where a player changes the piece.
    const walk = (
      written: IAutoMovieStagedCurve,
      what: string,
      span: IAutoMovieMotionInterval,
      near: number,
      channel: IChannel,
    ): void => {
      const curve: IAutoMovieStagedCurve = unrollCurve(written);
      for (const seam of listSeams(curve, what, span))
        judge(seam, near, channel);
      const { times, coefficients, width } = curve;
      if (isStill(coefficients, width)) return;
      for (const event of impactEvents) {
        const { second } = event;
        if (
          second <= Math.max(times[0]!, span.start) ||
          second >= Math.min(times[times.length - 1]!, span.end) ||
          times.includes(second)
        )
          continue;
        if (isPieceStill(times, coefficients, width, second)) continue;
        // An unplanned loose rigid-body impact cuts the loose body's root curves; non-loose kinematic joints keep smooth pieces.
        const isLooseRigidImpact: boolean =
          event.relation === -1 && event.statement.path.length === 0;
        if (
          isLooseRigidImpact &&
          channel.kind === "coordinate" &&
          rootHasImpactKnot(number, second)
        )
          continue;
        // A fixed kinematic obstacle hit by a simulated loose rigid body does not split its prescribed joints.
        if (
          isLooseRigidImpact &&
          channel.kind === "coordinate" &&
          bodyFixed &&
          event.bodies.some((other) => other !== number && rootHasImpactKnot(other, second))
        )
          continue;
        report({
          kind: "conflict", segments: ["bodies", number], value: second, expected: `A knot of ${what} of ${id} at ${second} s`,
          reason: `An impact of ${id} at ${second} s lies inside a piece of ${what}, so it changes nothing there.`,
          fix: "Cut the movement at the second of the impact.",
        });
      }
    };
    coordinates.forEach((curve, index) => {
      const { of, axis } = rig.coordinates[index]!;
      const near: number = coordinateTolerance(
        bodies[number]!.rig,
        index,
        tolerance,
      );
      if (curve >= 0)
        for (const span of exists)
        walk(
          motion.curves[curve]!,
          `the coordinate ${axis === null ? of : `${of}.${axis}`}`,
          span,
          near,
          { kind: "coordinate", index },
        );
    });
    const walkFrame = (
      { interval, place, attitude }: Pick<IAutoMovieStagedParted, "interval" | "place" | "attitude">,
      of: string,
    ): void => {
      walk(motion.curves[place]!, `the place of ${of}`, interval, tolerance.distance, { kind: "root" });
      walk(motion.curves[attitude]!, `the attitude of ${of}`, interval, AutoMovieGeometryMath.radians(tolerance.angle), { kind: "root" });
    };
    const readSides = (second: number): readonly IAutoMovieStagedSampleBody[] =>
      (["left", "right"] as const).map((side) => read({ second, side, rates: true }).bodies[number]!);
    placements.forEach((placement, index) => {
      walkFrame(placement, "the root");
      if (index === 0) return;
      const { start } = placement.interval;
      const [left, right] = readSides(start);
      for (const seam of comparePlaces(start, left!, right!, 0, "the root"))
        judge(seam, 0, { kind: "root" });
      // The player tells turning speeds in degrees.
      const [moves, turns] = compareRates(start, left!, right!, "the root");
      if (moves) judge(moves, tolerance.distance, { kind: "root" });
      if (turns) judge(turns, tolerance.angle, { kind: "root" });
    });
    for (const part of parted) {
      const { link, interval: { start } } = part;
      const of: string = `the link ${rig.links[link]!.id}`;
      walkFrame(part, of);
      const [left, right] = readSides(start);
      for (const seam of comparePlaces(start, left!, right!, link, of))
        judge(seam, 0, { kind: "root" });
    }
  }
}

/** Which degree of freedom a seam belongs to. */
type IChannel =
  | { readonly kind: "root" }
  | { readonly kind: "coordinate"; readonly index: number };

/**
 * List the knots of a curve inside a span of time at which its sides differ by more than
 * rounding.
 *
 * Before its first and behind its last knot a curve keeps its value, so a rate there is a
 * jump like any other.
 */
function listSeams(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  what: string,
  { start, end }: IAutoMovieMotionInterval,
): readonly ISeam[] {
  const seams: ISeam[] = [];
  const pieceAt = (piece: number): compareSides.IPiece | null =>
    piece < 0 || piece > times.length - 2
      ? null
      : {
          coefficients,
          first: 4 * width * piece,
          seconds: times[piece + 1]! - times[piece]!,
        };
  const rest = (
    piece: compareSides.IPiece,
    second: number,
  ): compareSides.IPiece => ({
    coefficients: Float64Array.from({ length: 4 * width }, (_, index) =>
      (index % 4 ? 0 : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, piece.first + index, second))),
    first: 0, seconds: piece.seconds,
  });
  for (const [knot, second] of times.entries()) {
    if (second <= start || second >= end) continue;
    const [before, behind] = [pieceAt(knot - 1), pieceAt(knot)];
    const left: compareSides.IPiece = before ?? rest(behind!, 0);
    const right: compareSides.IPiece = behind ?? rest(before!, before!.seconds);
    const apart = compareSides(width, left, right);
    if (apart.value <= apart.valueSpan && apart.rate <= apart.rateSpan)
      continue;
    const sides: readonly number[] = Array.from({ length: width }, (
      _,
      component,
    ) => 4 * component).flatMap((
      at,
    ) =>
      [AutoMovieGeometryCubicPieceOperations.cubicValue(left.coefficients, left.first + at, left.seconds), right.coefficients[right.first + at]!]);
    seams.push({ second, what, sides, ...apart });
  }
  return seams;
}

/** Compare where a link stands on both sides of a second at which something else begins to place it. */
function comparePlaces(
  second: number,
  left: IAutoMovieStagedSampleBody,
  right: IAutoMovieStagedSampleBody,
  link: number,
  of: string,
): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  const [from, to] = [left, right].map(({ frames }) =>
    frames.subarray(7 * link, 7 * link + 3),
  );
  const [one, other] = [
    left.frames.subarray(7 * link + 3, 7 * link + 7),
    right.frames.subarray(7 * link + 3, 7 * link + 7),
  ];
  const along: number = one.reduce((sum, number, index) => sum + number * other[index]!, 0) < 0
    ? -1
    : 1;
  const turned: number = 2 *
    lengthOf(Array.from(one, (number, index) => along * other[index]! - number));
  return [
    {
      second,
      what: `the place of ${of}`,
      sides: [...from!, ...to!],
      value: apartOf(from!, to!),
      valueSpan: SEAM_ROUNDING * Math.max(1, lengthOf(to!)),
      rate: 0,
      rateSpan: 0,
    },
    {
      second,
      what: `the attitude of ${of}`,
      sides: [...one, ...other],
      value: turned,
      valueSpan: SEAM_ROUNDING,
      rate: 0,
      rateSpan: 0,
    },
  ];
}

/** Compare how a root moves and how it turns on both sides of a change of its holder. */
function compareRates(
  second: number,
  left: IAutoMovieStagedSampleBody,
  right: IAutoMovieStagedSampleBody,
  of: string,
): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  return ["place", "attitude"].map((what, index): ISeam => {
    const [one, other] = [left, right].map(({ velocities }) =>
      velocities!.subarray(3 * index, 3 * index + 3),
    );
    return {
      second,
      what: `the ${what} of ${of}`,
      sides: [...one!, ...other!],
      value: 0,
      valueSpan: 0,
      rate: apartOf(one!, other!),
      rateSpan: SEAM_ROUNDING * Math.max(1, lengthOf(other!)),
    };
  });
}

function apartOf(one: Float64Array, other: Float64Array): number {
  return lengthOf(Array.from(one, (number, index) => other[index]! - number));
}

/** Whether the single cubic piece containing `second` is constant (zero linear, quadratic, and cubic terms). */
function isPieceStill(
  times: Float64Array,
  coefficients: Float64Array,
  width: number,
  second: number,
): boolean {
  let lo: number = 0;
  let hi: number = times.length - 2;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (times[mid]! <= second) lo = mid;
    else hi = mid - 1;
  }
  const base: number = 4 * width * lo;
  for (let component: number = 0; component < width; ++component) {
    const at: number = base + 4 * component;
    if (
      coefficients[at + 1] !== 0 ||
      coefficients[at + 2] !== 0 ||
      coefficients[at + 3] !== 0
    )
      return false;
  }
  return true;
}
