import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";

import {
  acosBinary64,
  cbrtBinary64,
  cosBinary64,
} from "../binary64/binary64Operations";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import type { ICoursedSections } from "./ICoursedSections";
import { PRISM_TETRAHEDRA } from "./PRISM_TETRAHEDRA";
import { coursedSections } from "./coursedSections";
import { extrusionRings } from "./extrusionRings";
import { outlinePoints } from "./outlinePoints";
import { scaleOutline } from "./scaleOutline";
import { stretchPrisms } from "./stretchPrisms";
import { tetrahedronTurn } from "./tetrahedronTurn";

/**
 * The extrusion whose outline has the size at which the solid has a mass.
 *
 * For fixed faces every corner moves in a straight line as the outline grows, a wall's
 * inner ones too. The volume is at most cubic in the size. One to four readings give its
 * coefficients. The first positive root is refined within a bracket.
 */
export function weighedExtrusion(
  { weight, ...declared }: IAutoMovieModelShapeExtrusion,
  mass: number,
): IAutoMovieModelShapeExtrusion {
  if (!weight || weight.density <= 0 || mass <= 0)
    throw new RangeError("A size is found from a positive mass and density");
  const shape: IAutoMovieModelShapeExtrusion = declared.rectangularHoles?.length || declared.holeGrid
    ? extrusionRings(declared)
    : declared;
  const { depth } = shape;
  if (shape.edge)
    throw new RangeError("The size that a mass gives is that of an extrusion with sharp edges");
  if (
    (depth ===
    undefined) === (shape.course ===
    undefined) ||
    (depth !== undefined &&
    depth <= 0)
  )
    throw new RangeError("An extrusion has either a positive depth or a course");
  const course: IAutoMovieModelShapeExtrusion.ICourse = shape.course ??
    { along: { pieces: [{ length: depth! }] } };
  const volume: number = mass / weight.density;
  // The size decides how many edges an arc takes, which moves the volume by their error.
  const first: ISizeSolve = sizeOf(shape, course, volume);
  const near: IAutoMovieModelShapeExtrusion = scaled(shape, first.scale);
  const needsSecond: boolean =
    hasCurvedOutline(shape) ||
    (course.segments === undefined &&
      !isStraightCourse(course) &&
      (shape.wall !== undefined || cutsChanged(first, first.scale)));
  const sized: IAutoMovieModelShapeExtrusion = needsSecond
    ? scaled(near, sizeOf(near, course, volume).scale)
    : near;
  return shape.course ? sized : extrusionRings(sized);
}

interface ISizeSolve {
  readonly scale: number;
  readonly cuts: readonly number[];
  readonly line: ICoursedSections["line"];
  readonly unitCorners: readonly { readonly x: number; readonly y: number }[];
}

function hasCurvedOutline(
  shape: Pick<IAutoMovieModelShapeExtrusion, "outer" | "holes">,
): boolean {
  if (shape.outer.some((item): boolean => !("x" in item))) return true;
  if (
    shape.holes?.some((hole): boolean =>
      hole.some((item): boolean => !("x" in item)),
    )
  )
    return true;
  return false;
}

function isStraightCourse(
  course: IAutoMovieModelShapeExtrusion.ICourse,
): boolean {
  const { along } = course;
  if ("pieces" in along)
    return !along.closed && along.pieces.every((piece): boolean => !("radius" in piece));
  return !along.closed && along.join === "straight" && along.points.length === 2;
}

function cutsChanged(solve: ISizeSolve, factor: number): boolean {
  const scaledCorners = solve.unitCorners.map((p) => ({
    x: p.x * factor,
    y: p.y * factor,
  }));
  const next: readonly number[] = solve.line.cuts(scaledCorners);
  if (next.length !== solve.cuts.length) return true;
  for (let i: number = 0; i < next.length; ++i)
    if (next[i] !== solve.cuts[i]) return true;
  return false;
}

function scaled(
  shape: IAutoMovieModelShapeExtrusion,
  size: number,
): IAutoMovieModelShapeExtrusion {
  const by = { x: size, y: size };
  return {
    ...shape,
    outer: scaleOutline(shape.outer, by),
    ...(shape.holes && { holes: shape.holes.map((hole) => scaleOutline(hole, by)) }),
  };
}

/** The size, over the stated one, at which an outline of as many corners holds a volume. */
function sizeOf(
  { outer, holes, wall }: IAutoMovieModelShapeExtrusion,
  course: IAutoMovieModelShapeExtrusion.ICourse,
  volume: number,
): ISizeSolve {
  const fixed: IAutoMovieModelShapeExtrusion = {
    type: "extrusion",
    outer: outlinePoints(outer),
    ...(holes && { holes: holes.map(outlinePoints) }),
    ...(wall && { wall }),
  };
  const firstRun: ICoursedSections = coursedSections(fixed, course);
  const { cuts, line } = firstRun;
  const unitCorners: readonly { readonly x: number; readonly y: number }[] =
    fixed.outer.map((item) => ({ x: (item as { readonly x: number }).x, y: (item as { readonly y: number }).y }));
  const one: number = volumeOf(firstRun);
  // Without a wall every corner moves linearly from its section centre (C + s*q).
  // Every tetrahedron triple product with >= 2 centre-difference columns vanishes,
  // leaving V(s) = c2*s^2 + c3*s^3, and on a straight course c3 = 0 identically.
  if (!wall) {
    if (isStraightCourse(course)) {
      const areaLen: number = Math.abs(one);
      if (areaLen > 0) {
        const direct: number = Math.sqrt(volume / areaLen);
        if (direct > 0 && direct !== Infinity)
          return { scale: direct, cuts, line, unitCorners };
        throw new RangeError("No size of the outline gives this mass along so bent a course");
      }
    } else {
      const two: number = volumeOf(coursedSections(scaled(fixed, 2), course, cuts));
      const rawC3: number = (two - 4 * one) / 4;
      const rawC2: number = one - rawC3;
      if (rawC2 !== 0) {
        const sign: number = Math.sign(rawC2);
        const c2: number = sign * rawC2;
        const c3: number = sign * rawC3;
        const read = (size: number): number => size * size * (c2 + c3 * size);
        const deriv = (size: number): number => size * (2 * c2 + 3 * c3 * size);
        const peak: number = c3 < 0 ? (-2 * c2) / (3 * c3) : Infinity;
        if (peak < Infinity && read(peak) < volume)
          throw new RangeError("No size of the outline gives this mass along so bent a course");
        const guess: number = solvePositiveCubicRoot(-volume, 0, c2, c3, peak);
        if (guess <= 0 || Math.abs(guess) === Infinity)
          throw new RangeError("No size of the outline gives this mass along so bent a course");
        return {
          scale: polishPositiveRoot(guess, volume, peak, read, deriv),
          cuts,
          line,
          unitCorners,
        };
      }
    }
  }
  const two: number = volumeOf(coursedSections(scaled(fixed, 2), course, cuts));
  const three: number = volumeOf(coursedSections(scaled(fixed, 3), course, cuts));
  const four: number = volumeOf(coursedSections(scaled(fixed, 4), course, cuts));
  const first: number = two - one;
  const second: number = three - 2 * two + one;
  const third: number = four - 3 * three + 3 * two - one;
  const sign: number = Math.sign(four);
  const read = (size: number): number => {
    const u: number = size - 1;
    return sign *
      (one +
      u * (first +
      (u -
      1) / 2 * (second +
      (u -
      2) / 3 * third)));
  };
  const deriv = (size: number): number => {
    const u: number = size - 1;
    return sign *
      (first +
      (u - 0.5) * second +
      ((3 * u * u - 6 * u + 2) / 6) * third);
  };
  // Convert Newton differences at s = 1, 2, 3, 4 into standard cubic V(s) = c0 + c1*s + c2*s^2 + c3*s^3
  // to solve directly in closed form (Cardano/Viète) without unbounded doubling or 53-bit bisection.
  const c3: number = (sign * third) / 6;
  const c2: number = sign * (second / 2 - third);
  const c1: number = sign * (first - 1.5 * second + (11 * third) / 6);
  const c0: number = sign * (one - first + second - third);
  // Find the smallest positive local maximum (if any) where V'(s) = c1 + 2*c2*s + 3*c3*s^2 crosses from + to -.
  let peak: number = Infinity;
  if (Math.abs(c3) > 1e-15 * Math.max(Math.abs(c2), Math.abs(c1))) {
    const discP: number = c2 * c2 - 3 * c1 * c3;
    if (discP >= 0) {
      const rootP: number = Math.sqrt(discP);
      for (const cand of [(-c2 - rootP) / (3 * c3), (-c2 + rootP) / (3 * c3)])
        if (cand > 0 && 2 * c2 + 6 * c3 * cand < 0 && cand < peak) peak = cand;
    }
  } else if (c2 < 0) {
    const cand: number = -c1 / (2 * c2);
    if (cand > 0) peak = cand;
  }
  if (peak < Infinity && read(peak) < volume)
    throw new RangeError("No size of the outline gives this mass along so bent a course");

  const guess: number = solvePositiveCubicRoot(c0 - volume, c1, c2, c3, peak);
  if (guess <= 0 || Math.abs(guess) === Infinity)
    throw new RangeError("No size of the outline gives this mass along so bent a course");

  return {
    scale: polishPositiveRoot(guess, volume, peak, read, deriv),
    cuts,
    line,
    unitCorners,
  };
}

function polishPositiveRoot(
  guess: number,
  volume: number,
  peak: number,
  read: (size: number) => number,
  deriv: (size: number) => number,
): number {
  let lo: number = Math.max(0, guess * (1 - 1e-6));
  let hi: number = Math.min(peak, guess * (1 + 1e-6));
  while (lo > 0 && read(lo) >= volume) lo *= 0.5;
  while (hi < peak && read(hi) < volume) {
    const nextHi: number = Math.min(peak, hi * 2);
    if (nextHi <= hi || Math.abs(nextHi) === Infinity)
      throw new RangeError("No size of the outline gives this mass along so bent a course");
    hi = nextHi;
  }
  if (read(hi) < volume)
    throw new RangeError("No size of the outline gives this mass along so bent a course");
  let x: number = guess > lo && guess < hi ? guess : lo + (hi - lo) * 0.5;
  for (let iter: number = 0; iter < 8; ++iter) {
    const val: number = read(x);
    const diff: number = val - volume;
    if (diff === 0) return x;
    if (diff < 0) lo = x;
    else hi = x;
    if (hi - lo <= 4 * Number.EPSILON * Math.max(1, hi)) break;
    const d: number = deriv(x);
    const step: number = d > 0 ? -diff / d : 0;
    const next: number = x + step;
    if (d > 0 && Math.abs(step) <= Number.EPSILON * Math.max(1, x)) {
      return next > lo && next < hi ? next : x;
    }
    x = next > lo && next < hi ? next : lo + (hi - lo) * 0.5;
  }
  return lo + (hi - lo) * 0.5;
}

/** Smallest positive real root of `d0 + c1*s + c2*s^2 + c3*s^3 = 0` in `(0, peak]`. */
function solvePositiveCubicRoot(
  d0: number,
  c1: number,
  c2: number,
  c3: number,
  peak: number,
): number {
  const scale: number = Math.max(
    Math.abs(d0),
    Math.abs(c1),
    Math.abs(c2),
    Math.abs(c3),
  );
  if (scale === 0) return 0;
  const a: number = c3 / scale;
  const b: number = c2 / scale;
  const c: number = c1 / scale;
  const d: number = d0 / scale;
  let best: number = Infinity;
  const accept = (cand: number): void => {
    if (cand > 0 && cand <= peak && cand < best) best = cand;
  };
  if (Math.abs(a) <= 1e-12 * Math.max(Math.abs(b), Math.abs(c), 1)) {
    if (Math.abs(b) <= 1e-12 * Math.max(Math.abs(c), 1)) {
      if (c !== 0) accept(-d / c);
    } else {
      const disc: number = Math.max(0, c * c - 4 * b * d);
      const root: number = Math.sqrt(disc);
      accept((-c + root) / (2 * b));
      accept((-c - root) / (2 * b));
    }
    return best < Infinity ? best : 0;
  }
  const qb: number = b / a;
  const qc: number = c / a;
  const qd: number = d / a;
  const shift: number = qb / 3;
  const p: number = qc - qb * shift;
  const q: number = (2 * qb * qb * qb - 9 * qb * qc + 27 * qd) / 27;
  const halfQ: number = 0.5 * q;
  const thirdP: number = p / 3;
  const disc: number = halfQ * halfQ + thirdP * thirdP * thirdP;
  if (disc > 0) {
    const s: number = Math.sqrt(disc);
    accept(cbrtBinary64(-halfQ + s) + cbrtBinary64(-halfQ - s) - shift);
  } else {
    const r: number = 2 * Math.sqrt(Math.max(0, -thirdP));
    const denom: number = p * r;
    const arg: number = denom !== 0
      ? Math.min(1, Math.max(-1, (3 * q) / denom))
      : 0;
    const theta: number = acosBinary64(arg) / 3;
    const twoThirdPi: number = (2 * Math.PI) / 3;
    for (let k: number = 0; k < 3; ++k)
      accept(r * cosBinary64(theta - k * twoThirdPi) - shift);
  }
  return best < Infinity ? best : 0;
}

/** The signed volume between sections, with the same outer faces as the assembled cells. */
function volumeOf({ sections, faces }: ICoursedSections): number {
  let sum: number = 0;
  for (let i: number = 1; i < sections.length; ++i) {
    if (sections[i]!.begins) continue;
    const before = sections[i - 1]!.points;
    const after = sections[i]!.points;
    // A single convex outline gives one hull per stretch. On a bend a tapered
    // side can twist, so a fixed diagonal may cut away part of that hull.
    if (faces.length === 1 && faces[0]!.some((a, j, face) => {
      const b = face[(j + 1) % face.length]!;
      return tetrahedronTurn([before[a]!, before[b]!, after[b]!, after[a]!]) !== 0;
    })) {
      const hull = buildPhysicalHullFaces([...before, ...after], false);
      for (const { loop } of hull.faces)
        for (let j = 2; j < loop.length; ++j)
          sum += tetrahedronTurn([hull.centre, loop[0]!, loop[j - 1]!, loop[j]!]);
      continue;
    }
    for (const face of faces)
      for (
        const { points, turned } of
        stretchPrisms(before, after, face)
      )
        for (const corners of PRISM_TETRAHEDRA)
          sum +=
            (turned ? -1 : 1) * tetrahedronTurn(corners.map((k) => points[k]!));
  }
  return sum / 6;
}
