import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometrySheetMeshOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetHold } from "./ISheetHold";
import { readCarryingPoints } from "./readCarryingPoints";

/**
 * Least depth of a sheet in the side of a square of its area. `AutoMovieGeometrySheetMeshOperations.layHeldSheet` clamps
 * a line over 1 / 262144 of that side, and the error of such a clamp is bounded from a hundred of them on.
 */
const LEAST_DEPTH: number = 100 / 262144;

/** Greatest coordinate in the same side. The rounding of greater ones makes the clamp wider. */
const GREATEST_REACH: number = 500_000;

/**
 * Greatest rise of a sheet for each metre from its line at which `AutoMoviePhysicsSheetMechanics.cellLength` bounds its
 * bends at every depth: that of 30 degrees upward. A deeper sheet that leaves more steeply is near to buckling.
 */
const GREATEST_RISE: number = 1 / 2;

/**
 * Measure how much of a flat sheet its one hold takes, from the corners of the held site.
 *
 * The corners are laid on the plane of the sheet and cut off at its outline. What lies beside the outline by no more than
 * the rounding of the coordinates lies on it, as `AutoMovieGeometrySheetMeshOperations.layHeldSheet` meets it. A
 * straight line is measured along itself. A patch and a point are measured across the way to the middle of the sheet,
 * in which they are pulled. A width that is not level counts as 0, since the whole weight can gather at its upper end.
 *
 * The answer is null for a hold whose width does not tell the tension: a curved or closed line, a line or a patch
 * beside the sheet, of which only the nearest points are held, and a patch around the middle, which is not pulled to
 * one side.
 *
 * The strip equations are one-dimensional. The factor for deep strips has only been sampled.
 * Only a rectangle with one whole level side in the hold is derived, as far as `AutoMoviePhysicsSheetMechanics.cellLength`
 * bounds its bends and the narrow clamp of the line. One that leaves the line at most 30 degrees upward is so at any
 * depth, and one that leaves it more steeply only where it is no deeper than its bending length. A sheet of uneven depth pulls harder
 * below its deepest part than its weight for the breadth tells. A point, a patch and a curved line hold whole cells.
 *
 * @param form The sheet in the frame of the root.
 * @param corners The corners of the surface of the site in the same frame. One corner is a point. A sheet without
 * any corner is held by nothing and lies on something that bears at most its weight at a point.
 * @param patch Whether the corners go around a patch. Else they follow a line.
 * @param up Unit direction upward at rest, in the same frame.
 * @param load Kilograms spread over the panel and the stiff parts it carries at places in the root frame.
 * With no placed weights the centre is the area centroid. Pass null when sizing needs no moment.
 */
export function sheetHold(
  form: AutoMovieGeometrySheetMeshOperations.ISheetForm,
  corners: readonly IAutoMovieVector3[],
  patch: boolean,
  up: IAutoMovieVector3,
  load?: null | {
    readonly spread: number;
    readonly placed: readonly { readonly mass: number; readonly place: IAutoMovieVector3 | null }[];
  },
): ISheetHold | null {
  const outline: readonly IAutoMovieVector2[] = form.outline.map(planar);
  if (corners.length === 0) return { width: 0, breadth: leastMeasure(outline), derivedFrom: Infinity };
  const flat: readonly IAutoMovieVector3[] = corners.map((corner) =>
    AutoMovieGeometrySheetMeshOperations.flatOf(form, corner));
  const shape: readonly IAutoMovieVector2[] = flat.map(planar);
  // The coordinates on the plane can be small sums of large terms. Those in space show the rounding.
  const places: readonly IAutoMovieVector3[] = [...corners, ...form.outline.map(({ x, z }) =>
    AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(form.origin, form.along, x), form.across, z))];
  const rounding: number = AutoMovieGeometryPlanarGeometry.planarRounding(
    places.flatMap(({ x, y, z }): readonly IAutoMovieVector2[] => [{ x, y }, { x: z, y: 0 }]),
  );
  // Fix the sign of the projection even if a site lists the same line backwards.
  const [a, b] = farthest(shape);
  const [from, to] = a.x < b.x || (a.x === b.x && a.y <= b.y) ? [a, b] : [b, a];
  const length: number = distance(from, to);
  if (length <= rounding) return across(from);
  const own: IAutoMovieVector2 = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const side: IAutoMovieVector2 = { x: -own.y, y: own.x };
  const straight: boolean = extent(shape, side) <= rounding;
  if (!straight) {
    if (!patch) return null;
    const held: readonly IAutoMovieVector2[] = cutWithin(
      AutoMovieGeometryMath.prepareConvexHull2D()(flat).map(planar),
      outline,
      rounding,
    );
    if (held.length === 0) return null;
    const [first, last] = farthest(held);
    const reach: number = distance(first, last);
    // A patch that only meets a side holds a line of it, and an area without breadth has no middle of its own.
    const isLine: boolean = reach <= rounding ||
      extent(held, { x: (first.y - last.y) / reach, y: (last.x - first.x) / reach }) <= 2 * rounding;
    return across(isLine
      ? { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
      : AutoMovieGeometryPlanarGeometry.outlineCentroid(held), held);
  }
  const cut = intervalWithin(from, to, outline, rounding);
  if (cut === null) return null;
  const ends = range(outline, own);
  const [low, high] = ends;
  const breadth = high - low;
  const width = Math.abs(rise(own)) * breadth <= rounding
    ? Math.min(breadth, (cut[1] - cut[0]) * length)
    : 0;
  const depths = range(outline, side);
  const depth = depths[1] - depths[0];
  const start = Math.max(0, Math.min(breadth - width, dot(from, own) - low + cut[0] * length));
  const level: boolean = !patch && width > 0 && depth > 0;
  // At full breadth every weight is over the hold, so Physics needs no moment.
  const centre = load !== null && level && width < breadth ? massCentre() : undefined;
  return {
    width,
    breadth,
    ...(level && { start, depth }),
    ...(centre !== undefined && { centre }),
    derivedFrom: width >= breadth - rounding && isRectangle()
      ? boundedFrom(dot(from, side))
      : Infinity,
  };

  /** Measure from the same end as start. A fan covers the convex panel before any cell size is known. */
  function massCentre(): number | undefined {
    let mass: number = load?.spread ?? 1;
    let moment: number = mass * (dot(AutoMovieGeometryPlanarGeometry.outlineCentroid(outline), own) - low);
    let carrying: ReturnType<typeof readCarryingPoints> | undefined;
    for (const { mass: weight, place } of load?.placed ?? []) {
      if (weight === 0) continue;
      if (place === null) return undefined;
      carrying ??= readCarryingPoints(
        form.outline,
        Uint32Array.from(outline.slice(2).flatMap((_, i) => [0, i + 1, i + 2])),
      );
      const points = carrying(AutoMovieGeometrySheetMeshOperations.flatOf(form, place));
      if (points.length === 0) return undefined;
      for (const point of points) moment += weight * point.weight * (dot(outline[point.index]!, own) - low);
      mass += weight;
    }
    const at: number = moment / mass;
    return Number.isFinite(at) ? Math.max(0, Math.min(breadth, at)) : undefined;
  }

  /** Whether the outline has all four corners of the box around it along two square directions. */
  function isRectangle(): boolean {
    return ends.every((x) => depths.every((y) => outline.some((corner) =>
      AutoMovieGeometryMath.hypot(dot(corner, own) - x, dot(corner, side) - y) <= rounding)));
  }

  /** The least bending length for a rectangle that a level line holds at a place along a direction. */
  function boundedFrom(at: number): number {
    const [first, last] = depths;
    // A line within the sheet has parts of it on both sides.
    const [isFirst, isLast]: readonly [boolean, boolean] = [at - first <= rounding, last - at <= rounding];
    const size: number = Math.sqrt(form.area);
    const reach: number = Math.max(...places.flatMap(({ x, y, z }) => [Math.abs(x), Math.abs(y), Math.abs(z)]));
    if (!(isFirst || isLast) || depth < LEAST_DEPTH * size || reach > GREATEST_REACH * size) return Infinity;
    return (isFirst ? 1 : -1) * rise(side) * depth <= GREATEST_RISE * depth + rounding ? 0 : depth;
  }

  /** Measure a point, or a patch around a middle, across the way from it to the middle of the sheet. */
  function across(middle: IAutoMovieVector2, area?: readonly IAutoMovieVector2[]): ISheetHold | null {
    const goal: IAutoMovieVector2 = AutoMovieGeometryPlanarGeometry.outlineCentroid(outline);
    const way: number = distance(middle, goal);
    // A point in the middle is pulled to no side, and the least measure of the sheet gives the shortest cells.
    if (way <= rounding)
      return area === undefined ? { width: 0, breadth: leastMeasure(outline), derivedFrom: Infinity } : null;
    const direction: IAutoMovieVector2 = { x: (middle.y - goal.y) / way, y: (goal.x - middle.x) / way };
    return {
      width: area !== undefined && isLevel(direction) ? extent(area, direction) : 0,
      breadth: extent(outline, direction),
      derivedFrom: Infinity,
    };
  }

  /** Whether nothing but rounding raises one side of the sheet above the other in a direction. */
  function isLevel(direction: IAutoMovieVector2): boolean {
    return Math.abs(rise(direction)) * extent(outline, direction) <= rounding;
  }

  /** How far a unit of a direction of the sheet goes upward. */
  function rise({ x, y }: IAutoMovieVector2): number {
    return x * AutoMovieGeometryVector3.dot(form.along, up) + y * AutoMovieGeometryVector3.dot(form.across, up);
  }
}

/**
 * The interval along a line that lies on a convex outline, or beside it by no more than a distance.
 *
 * @returns Null for a line that lies farther beside it everywhere.
 */
function intervalWithin(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  outline: readonly IAutoMovieVector2[],
  slack: number,
): readonly [number, number] | null {
  let [first, last]: [number, number] = [0, 1];
  for (const beside of sidesOf(outline, slack)) {
    const [start, end]: readonly [number, number] = [beside(from), beside(to)];
    if (start > 0 && end > 0) return null;
    if (start > 0) first = Math.max(first, start / (start - end));
    if (end > 0) last = Math.min(last, start / (start - end));
  }
  return first <= last ? [first, last] : null;
}

/** The part of a convex shape on a convex outline, or beside it by no more than a distance. It is empty for one farther out. */
function cutWithin(
  shape: readonly IAutoMovieVector2[],
  outline: readonly IAutoMovieVector2[],
  slack: number,
): readonly IAutoMovieVector2[] {
  return sidesOf(outline, slack).reduce((held, beside) => held.flatMap((from, index) => {
    const to: IAutoMovieVector2 = held[(index + 1) % held.length]!;
    const [start, end]: readonly [number, number] = [beside(from), beside(to)];
    const share: number = start / (start - end);
    return [
      ...(start <= 0 ? [from] : []),
      ...(start > 0 !== end > 0 ? [{ x: from.x + share * (to.x - from.x), y: from.y + share * (to.y - from.y) }] : []),
    ];
  }), shape);
}

/** How far a point lies beyond each side of a convex outline, less a distance. */
function sidesOf(
  outline: readonly IAutoMovieVector2[],
  slack: number,
): readonly ((point: IAutoMovieVector2) => number)[] {
  const middle: IAutoMovieVector2 = AutoMovieGeometryPlanarGeometry.outlineCentroid(outline);
  return outline.flatMap((corner, index) => {
    const next: IAutoMovieVector2 = outline[(index + 1) % outline.length]!;
    const length: number = distance(corner, next);
    if (length === 0) return [];
    const normal: IAutoMovieVector2 = { x: (next.y - corner.y) / length, y: (corner.x - next.x) / length };
    const sign: number = dot(middle, normal) > dot(corner, normal) ? -1 : 1;
    return [(point: IAutoMovieVector2): number => sign * (dot(point, normal) - dot(corner, normal)) - slack];
  });
}

/** The least distance between two parallel lines that enclose a convex outline. One of them lies on an edge. */
function leastMeasure(outline: readonly IAutoMovieVector2[]): number {
  return outline.reduce((least, from, index) => {
    const to: IAutoMovieVector2 = outline[(index + 1) % outline.length]!;
    const length: number = distance(from, to);
    return length > 0
      ? Math.min(least, extent(outline, { x: (from.y - to.y) / length, y: (to.x - from.x) / length }))
      : least;
  }, Infinity);
}

/** The first two of the points that lie farthest apart. */
function farthest(points: readonly IAutoMovieVector2[]): readonly [IAutoMovieVector2, IAutoMovieVector2] {
  let best: readonly [IAutoMovieVector2, IAutoMovieVector2] = [points[0]!, points[0]!];
  for (const [index, from] of points.entries())
    for (const to of points.slice(index + 1))
      if (distance(from, to) > distance(...best)) best = [from, to];
  return best;
}

/** How far some points reach along a unit direction. */
function extent(points: readonly IAutoMovieVector2[], direction: IAutoMovieVector2): number {
  const [low, high]: readonly [number, number] = range(points, direction);
  return high - low;
}

/** The least and the greatest place of some points along a unit direction. */
function range(points: readonly IAutoMovieVector2[], direction: IAutoMovieVector2): readonly [low: number, high: number] {
  const places: readonly number[] = points.map((point) => dot(point, direction));
  return [Math.min(...places), Math.max(...places)];
}

function dot(a: IAutoMovieVector2, b: IAutoMovieVector2): number {
  return a.x * b.x + a.y * b.y;
}

function distance(a: IAutoMovieVector2, b: IAutoMovieVector2): number {
  return AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
}

/** A point on the plane of a sheet in the axes of its threads. */
function planar({ x, z }: IAutoMovieVector3): IAutoMovieVector2 {
  return { x, y: z };
}
