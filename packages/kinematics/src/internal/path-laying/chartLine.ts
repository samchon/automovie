import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigSurfaceLine,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import { chainBounds } from "../path-playing/chainBounds";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ISurfaceChart } from "./ISurfaceChart";
import { UNIT_CIRCLE } from "./UNIT_CIRCLE";
import { boundPolynomial } from "./boundPolynomial";
import { scaleBounds } from "./scaleBounds";
import { tellWay } from "./tellWay";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * A line of points along which a site runs, with the metres that the site moves.
 *
 * The site keeps its distance from the line and turns with it by the least turn at each bend.
 * On the outside of a bend it goes around the corner on an arc. On the inside both straight
 * ways meet before the corner, and there the join is rounded within the tolerance.
 *
 * Where the site cannot keep its distance all along, it runs on the line itself.
 *
 * @param findings Gets why the site does not keep its distance.
 * @param onto Whether the site runs on the line itself, wherever it begins.
 */
export function chartLine(
  line: IAutoMovieRigSurfaceLine,
  tolerance: number,
  findings: StagedFinding[],
  onto: boolean = false,
): ISurfaceChart {
  const { closed } = line;
  const V = AutoMovieGeometryVector3;
  const points = line.points.filter((point, index) =>
    !index || V.distance(point, line.points[index - 1]!) > 0,
  );
  if (
    closed &&
    points.length > 1 &&
    V.distance(points[0]!, points.at(-1)!) === 0
  )
    points.pop();
  if (points.length < 2) {
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const point = points[0] ?? zero;
    findings.push(tellWay({
      kind: "conflict",
      value: 0,
      expected: "A line with at least two distinct points",
      reason: "The line has no length, so the site stays at its only point.",
      fix: "Give the line two different points.",
    }, ["course", "on"]));
    return {
      locate: ({ along }) => ({ at: [0], out: Math.abs(along) }),
      enter: (place) => ({ at: [0], miss: V.distance(point, place) }),
      turn: () => [0],
      lift: () => ({ place: point, rate: zero }),
      up: () => ({ direction: UP, change: zero }),
      bounds: () => ({ place: [0, 0, 0, 0, 0], up: [1, 0, 0, 0, 0] }),
      period: null,
      widest: null,
      breaks: [],
      outside: () => 0,
    };
  }
  const Q = AutoMovieGeometryQuaternion;
  /** Without a distance no bend, end or turn of the line stands against the site. */
  const runOnto = (
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): ISurfaceChart => {
    findings.push(
      tellWay(
        {
          kind: "conflict",
          value,
          expected,
          reason: `${reason} The way runs on the line itself.`,
          fix,
        },
        ["course", "on"],
      ),
    );
    return chartLine(line, tolerance, findings, true);
  };
  const steps = points.slice(closed ? 0 : 1).map((_, index) => {
    const step: IAutoMovieVector3 = V.subtract(
      points[(index + 1) % points.length]!,
      points[index]!,
    );
    const length: number = V.length(step);
    return { from: points[index]!, length, way: V.scale(step, 1 / length) };
  });
  // The part nearest to the site, and the place on it.
  let near: { readonly part: number; readonly at: number; readonly distance: number } = {
    part: 0,
    at: 0,
    distance: Infinity,
  };
  steps.forEach(({ from, way, length }, part) => {
    const at: number = Math.min(length, Math.max(0, -V.dot(from, way)));
    const distance: number = V.length(V.addScaled(from, way, at));
    if (distance < near.distance) near = { part, at, distance };
  });
  const between = (from: number, to: number): IAutoMovieQuaternion => AutoMovieGeometryMath.rotationBetween(
    steps[from]!.way,
    steps[to]!.way,
  );
  const turns: IAutoMovieQuaternion[] = steps.map(() => STILL);
  for (let part: number = near.part +
    1; part < steps.length; ++part)
    turns[part] =
      Q.normalize(Q.multiply(between(part - 1, part), turns[part - 1]!));
  for (let part: number = near.part -
    1; part >= 0; --part)
    turns[part] =
      Q.normalize(Q.multiply(between(part + 1, part), turns[part + 1]!));
  /** From the line to the site where the site is nearest. */
  const arm: IAutoMovieVector3 = V.scale(
    V.addScaled(steps[near.part]!.from, steps[near.part]!.way, near.at),
    onto ? 0 : -1,
  );
  const beside: number = Math.abs(V.dot(arm, steps[near.part]!.way));
  if (beside > tolerance)
    return runOnto(beside, "A site beside a part of its line", `The site lies ${beside} m beyond the nearest part of the line, so it has no distance that it could keep.`, "Put the site beside a part of the line.");
  const straights: readonly IStraight[] = steps.map((
    { from, way, length },
    part,
  ) =>
    ({ from: V.add(from, Q.rotateVector(turns[part]!, arm)), way, length, turn: turns[part]! }));

  const last: number = straights.length - 1;
  if (closed) {
    const around: IAutoMovieVector3 = Q.rotateVector(
      Q.normalize(Q.multiply(between(last, 0), turns[last]!)),
      arm,
    );
    const missed: number = V.distance(around, Q.rotateVector(turns[0]!, arm));
    if (missed > tolerance)
      return runOnto(missed, "A line that brings its site back as it was", `Once around the closed line the site has turned about it and lies ${missed} m beside its place.`, "Put the site on the line itself, or lay the line in a plane.");
  }
  const bends: IBend[] = [];
  for (let part: number = 0; part < (closed ? straights.length : last); ++part) {
    const [came, goes]: readonly [IStraight, IStraight] = [
      straights[part]!,
      straights[(part + 1) % straights.length]!,
    ];
    const turned: IAutoMovieVector3 = V.cross(came.way, goes.way);
    const [sine, cosine]: readonly [number, number] = [
      V.length(turned),
      V.dot(came.way, goes.way),
    ];
    const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
    const folds: boolean = cosine < 0 && sine <= ROUNDING;
    if (folds && V.length(arm) > tolerance)
      return runOnto(180, "A line that does not fold onto itself", `The line turns back at point ${(part + 1) % points.length}, so its site has no side there.`, "Lead the line around by one more point.");
    // Where the line folds back the parts before and behind it differ by the turn that joins them.
    const axis: IAutoMovieVector3 = folds
      ? V.normalize(between(part, (part + 1) % straights.length))
      : sine <= ROUNDING
        ? UP
        : V.scale(turned, 1 / sine);
    const held: IAutoMovieVector3 = Q.rotateVector(came.turn, arm);
    // The side to which the line bends. A site there is inside of the bend.
    const inward: number = V.dot(held, V.cross(axis, came.way));
    const spared: number = sine <= ROUNDING
      ? 0
      : (Math.max(0, inward) * sine) / (1 + cosine);
    bends.push({
      axis,
      angle,
      spared,
      arm: held,
      metres: sine <= ROUNDING ? 0 : Math.max(0, -inward) * angle,
    });
  }

  const stretches: IStretch[] = [];
  const begins: number[] = [];
  let whole: number = 0;
  for (const [part, { length }] of straights.entries()) {
    const [before, after]: readonly (IBend | undefined)[] = [
      bends[part - 1] ?? (closed ? bends.at(-1) : undefined),
      bends[part],
    ];
    const passed: number = length -
      (before?.spared ??
      0) -
      (after?.spared ??
      0);
    if (passed <= 0)
      return runOnto(length, "Parts longer than the distance of the site from the line asks for", `Part ${part} of the line is ${length} m long, and its bends leave the site nothing of it.`, "Move the site nearer to the line, or take points out of it.");
    // Where the site would be at the begin of the part, also where it does not pass that.
    begins.push(whole - (before?.spared ?? 0));
    stretches.push({ begin: whole, end: whole + passed, part, bend: null });
    whole += passed;
    if (after && after.metres > 0)
      stretches.push({ begin: whole, end: whole + after.metres, part, bend: after });
    whole += after?.metres ?? 0;
  }
  /** Metres before and behind each inner join over which it is rounded. */
  const runs = stretches.filter((stretch) => stretch.bend === null);
  const reaches: readonly number[] = bends.map((bend, part) => {
    if (bend.metres > 0 || bend.angle <= ROUNDING) return 0;
    const change: number = V.distance(
      straights[part]!.way,
      straights[(part + 1) % straights.length]!.way,
    );
    const room = (index: number): number => {
      const { begin, end } = runs[index]!;
      return (end - begin) / 2;
    };
    return Math.min(
      (6 * tolerance) / change,
      room(part),
      room((part + 1) % straights.length),
    );
  });

  const final: IStretch = stretches.at(-1)!;

  /**
   * The stretch that holds a coordinate, the rounded join in it that does, or -1, and on which side
   * of that join the coordinate lies.
   */
  const locate = (
    metres: number,
  ): { readonly stretch: IStretch; readonly join: number; readonly side: 1 | -1; readonly rounds: number } => {
    const rounds: number = closed ? Math.floor(metres / whole) : 0;
    const at: number = metres - whole * rounds;
    let lo: number = 0;
    let hi: number = stretches.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (at <= stretches[mid]!.end) hi = mid;
      else lo = mid + 1;
    }
    const stretch: IStretch = stretches[lo] ?? final;
    const { begin, end, part, bend } = stretch;
    if (bend) return { stretch, join: -1, side: 1, rounds };
    const [came, goes]: readonly [number, number] = [
      part === 0 ? (closed ? last : -1) : part - 1,
      part < last || closed ? part : -1,
    ];
    if (came >= 0 && reaches[came]! > at - begin)
      return { stretch, join: came, side: -1, rounds };
    if (goes >= 0 && reaches[goes]! > end - at)
      return { stretch, join: goes, side: 1, rounds };
    return { stretch, join: -1, side: 1, rounds };
  };

  /**
   * The place, its rate and the turn at a coordinate, for each metre of it, as they are on the side
   * of the coordinate `toward`.
   */
  const read = (
    metres: number,
    toward: number = metres,
  ): { readonly place: IAutoMovieVector3; readonly slope: IAutoMovieVector3; readonly turn: IAutoMovieQuaternion; readonly spin: IAutoMovieVector3 } => {
    const { stretch, join, side, rounds } = locate(toward);
    const at: number = metres - whole * rounds;
    const { from, way, turn } = straights[stretch.part]!;
    if (stretch.bend) {
      const { axis, angle, metres: length, arm: held } = stretch.bend;
      const spin: IAutoMovieVector3 = V.scale(axis, angle / length);
      const turned: IAutoMovieQuaternion = Q.fromAxisAngleVector(
        V.scale(spin, at - stretch.begin),
      );
      const now: IAutoMovieVector3 = Q.rotateVector(turned, held);
      const corner: IAutoMovieVector3 = V.subtract(
        V.addScaled(from, way, straights[stretch.part]!.length),
        held,
      );
      return {
        place: V.add(corner, now),
        slope: V.cross(spin, now),
        turn: Q.multiply(turned, turn),
        spin,
      };
    }
    const spot: IAutoMovieVector3 = V.addScaled(
      from,
      way,
      at - begins[stretch.part]!,
    );
    if (join < 0)
      return { place: spot, slope: way, turn, spin: { x: 0, y: 0, z: 0 } };
    // The same two cubics on either side of a rounded join, and a turn that is even over both.
    const reach: number = reaches[join]!;
    const inside: number = Math.max(
      0,
      reach - (side < 0 ? at - stretch.begin : stretch.end - at),
    );
    const change: IAutoMovieVector3 = V.subtract(
      straights[(join + 1) % straights.length]!.way,
      straights[join]!.way,
    );
    const { axis, angle } = bends[join]!;
    const spin: IAutoMovieVector3 = V.scale(axis, angle / (2 * reach));
    return {
      place: V.addScaled(
        spot,
        change,
        AutoMovieGeometryMath.pow(inside, 3) / (6 * reach * reach),
      ),
      slope: V.addScaled(
        way,
        change,
        (side * inside * inside) / (2 * reach * reach),
      ),
      turn: Q.multiply(
        Q.fromAxisAngleVector(V.scale(spin, side * inside)),
        turn,
      ),
      spin,
    };
  };
  /** The coordinate at which the site stands at a distance along the line itself, or the nearest one. */
  const metresAt = (along: number): ReturnType<ISurfaceChart["locate"]> => {
    const lengths: readonly number[] = straights.map(({ length }) => length);
    const total: number = lengths.reduce((sum, length) => sum + length, 0);
    const asked: number = lengths.slice(0, near.part).reduce((sum, length) => sum + length, near.at) +
      along;
    let rest: number = closed
      ? asked - total * Math.floor(asked / total)
      : Math.min(total, Math.max(0, asked));
    const beyond: number = closed ? 0 : Math.abs(asked - rest);
    let part: number = 0;
    while (part < last && rest > lengths[part]!) rest -= lengths[part++]!;
    const stretch: IStretch = runs[part]!;
    const wanted: number = begins[part]! + rest;
    const metres: number = Math.min(
      stretch.end,
      Math.max(stretch.begin, wanted),
    );
    const out: number = beyond + Math.abs(wanted - metres);
    return { at: [metres], out: out > ROUNDING * total ? out : 0 };
  };
  const enter: ISurfaceChart["enter"] = (place) => {
    let best: { readonly at: number; readonly miss: number } = {
      at: 0,
      miss: Infinity,
    };
    for (const { begin, end, part, bend } of stretches) {
      const { from, way, length } = straights[part]!;
      let at: number = begins[part]! + V.dot(V.subtract(place, from), way);
      if (bend) {
        const corner: IAutoMovieVector3 = V.subtract(
          V.addScaled(from, way, length),
          bend.arm,
        );
        const [out, to]: readonly IAutoMovieVector3[] = [bend.arm, V.subtract(place, corner)].map(
          (one) => V.addScaled(one, bend.axis, -V.dot(one, bend.axis)),
        );
        at =
          begin + ((end -
          begin) *
          AutoMovieGeometryMath.atan2(V.dot(V.cross(out!, to!), bend.axis), V.dot(out!, to!))) / bend.angle;
      }
      at = Math.min(end, Math.max(begin, at));
      const miss: number = V.distance(read(at).place, place);
      if (miss < best.miss) best = { at, miss };
    }
    return { at: [best.at], miss: best.miss };
  };
  return {
    locate: ({ along }) => metresAt(along),
    enter,
    turn: (place, direction) => [V.dot(direction, V.normalize(read(enter(place).at[0]!).slope))],
    lift: ([at], [rate], toward) => {
      const { place, slope } = read(at!, toward?.[0]);
      return { place, rate: V.scale(slope, rate!) };
    },
    up: ([at], [rate], toward) => {
      const { turn, spin } = read(at!, toward?.[0]);
      const direction: IAutoMovieVector3 = Q.rotateVector(turn, UP);
      return { direction, change: V.scale(V.cross(spin, direction), rate!) };
    },
    bounds: ([terms], from, to) => {
      const moved: Bounds = boundPolynomial(terms!, from, to).sizes;
      const middle: number = from + (to - from) / 2;
      const { stretch: { bend }, join } = locate(
        terms!.reduceRight((sum, one) => sum * middle + one, 0),
      );
      if (bend) {
        const turned: Bounds = chainBounds(
          UNIT_CIRCLE,
          scaleBounds(moved, bend.angle / bend.metres),
        );
        return { place: scaleBounds(turned, V.length(bend.arm)), up: turned };
      }
      if (join < 0) return { place: moved, up: [1, 0, 0, 0, 0] };
      const reach: number = reaches[join]!;
      const change: number = V.distance(
        straights[(join + 1) % straights.length]!.way,
        straights[join]!.way,
      );
      return {
        // The place is a cubic of the coordinate, whose slope lies between two unit directions.
        place: chainBounds([0, 1, change / reach, change / (reach * reach), 0], moved),
        up: chainBounds(UNIT_CIRCLE, scaleBounds(moved, bends[join]!.angle / (2 * reach))),
      };
    },
    period: closed ? whole : null, widest: null,
    breaks: [...new Set(stretches.flatMap(({ begin, end, part, bend }) => {
      const before: number = part > 0 || closed ? reaches[part > 0 ? part - 1 : last]! : 0;
      const after: number = part < last || closed ? reaches[part]! : 0;
      return bend ? [begin, end] : [begin, begin + before, end - after, end];
    }))].sort((a, b) => a - b),
    outside: () => 0,
  };
}

/** Share of a length below which a distance is rounding. */
const ROUNDING = 1e-9;

/** A straight part of the line as the frame passes it. */
interface IStraight {
  /** Where the frame is when it stands at the begin of the part. */
  readonly from: IAutoMovieVector3;

  /** Unit direction. */
  readonly way: IAutoMovieVector3;

  /** Metres of the part itself. */
  readonly length: number;

  /** The turn of the frame against the site. */
  readonly turn: IAutoMovieQuaternion;
}

/** A bend between two parts. */
interface IBend {
  readonly axis: IAutoMovieVector3;

  /** Angle of the bend, radians. */
  readonly angle: number;

  /** Metres of each part next to the bend that the frame does not pass. */
  readonly spared: number;

  /** Metres that the frame moves while it turns. */
  readonly metres: number;

  /** From the corner of the line to the frame when the bend begins. */
  readonly arm: IAutoMovieVector3;
}

/** A stretch of the coordinate: along a part, or around the bend behind it. */
interface IStretch {
  readonly begin: number;
  readonly end: number;
  readonly part: number;
  readonly bend: IBend | null;
}
