import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";

import {
  acosBinary64,
  cbrtBinary64,
  cosBinary64,
} from "../binary64/binary64Operations";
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
 * Every corner moves in a straight line as the outline grows, a wall's inner ones too, so the
 * volume is a polynomial of the third degree in the size and four readings give all of it.
 * The size is then found by halving until no number lies between.
 */
export function weighedExtrusion(
  { weight, ...shape }: IAutoMovieModelShapeExtrusion,
  mass: number,
): IAutoMovieModelShapeExtrusion {
  if (!weight || !(weight.density > 0 && mass > 0))
    throw new RangeError("A size is found from a positive mass and density");
  const { depth } = shape;
  if (shape.edge)
    throw new RangeError("The size that a mass gives is that of an extrusion with sharp edges");
  if (
    (depth ===
    undefined) === (shape.course ===
    undefined) ||
    (depth !== undefined &&
    !(depth >
    0))
  )
    throw new RangeError("An extrusion has either a positive depth or a course");
  const course: IAutoMovieModelShapeExtrusion.ICourse = shape.course ??
    { along: { pieces: [{ length: depth! }] } };
  const volume: number = mass / weight.density;
  // The size decides how many edges an arc takes, which moves the volume by their error.
  const near: IAutoMovieModelShapeExtrusion = scaled(
    shape,
    sizeOf(shape, course, volume),
  );
  const sized: IAutoMovieModelShapeExtrusion = scaled(
    near,
    sizeOf(near, course, volume),
  );
  return shape.course ? sized : extrusionRings(sized);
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
): number {
  const fixed: IAutoMovieModelShapeExtrusion = {
    type: "extrusion",
    outer: outlinePoints(outer),
    ...(holes && { holes: holes.map(outlinePoints) }),
    ...(wall && { wall }),
  };
  const firstRun: ICoursedSections = coursedSections(fixed, course);
  const { cuts } = firstRun;
  const one: number = volumeOf(firstRun);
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
  if (Math.abs(c3) > 1e-15 * Math.max(Math.abs(c2), Math.abs(c1), 1)) {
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

  // Polish the closed-form root with up to 6 safeguarded Newton steps on the exact Newton-form polynomial.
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

/** The signed volume between all sections, by the prisms the cells are cut from. */
function volumeOf({ sections, faces }: ICoursedSections): number {
  let sum: number = 0;
  for (let i: number = 1; i < sections.length; ++i) {
    if (sections[i]!.begins) continue;
    for (const face of faces)
      for (
        const { points, turned } of
        stretchPrisms(sections[i - 1]!.points, sections[i]!.points, face)
      )
        for (const corners of PRISM_TETRAHEDRA)
          sum +=
            (turned ? -1 : 1) * tetrahedronTurn(corners.map((k) => points[k]!));
  }
  return sum / 6;
}
