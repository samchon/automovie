import type { IAutoMovieModelShapeExtrusion } from "@automovie/interface";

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
  let low: number = 0;
  let high: number = 1;
  let highVal: number = read(high);
  while (highVal < volume) {
    const nextHigh: number = 2 * high;
    const nextVal: number = read(nextHigh);
    // Repeated doubling can overflow the cubic volume to Infinity.
    if (nextVal <= highVal || Math.abs(nextVal) === Infinity)
      throw new RangeError("No size of the outline gives this mass along so bent a course");
    low = high;
    high = nextHigh;
    highVal = nextVal;
  }
  // Safeguarded Newton on the known cubic inside [low, high], then finish the last few ULPs.
  let x: number = low + (high - low) * 0.5;
  for (let iter: number = 0; iter < 32; ++iter) {
    if (high - low <= 8 * Number.EPSILON * Math.max(1, high)) break;
    const val: number = read(x);
    if (val < volume) low = x;
    else high = x;
    const d: number = deriv(x);
    const next: number = d > 0 ? x - (val - volume) / d : low + (high - low) * 0.5;
    x = next > low && next < high ? next : low + (high - low) * 0.5;
  }
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) return high;
    if (read(middle) < volume) low = middle;
    else high = middle;
  }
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
