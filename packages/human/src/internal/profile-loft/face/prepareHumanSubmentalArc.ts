import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;
type Section = (place: number) => Point;

/**
 * Carry the submental profile into the available span below the chin.
 *
 * Measure the signed sagitta of the source meridian in its radial
 * plane. Remove the chord, since its inclination and both endpoints
 * already come from the person's measured neck and jaw. A quartic
 * with double zeros meets both tangents without moving the C-point.
 */
export function prepareHumanSubmentalArc(
  source: Section,
  stations: readonly [neck: number, border: number],
  direction: number,
  chord: Point,
  length: number,
  round: number,
  radius: number,
  weight: number,
): ((point: Point, share: number) => Point) | undefined {
  const span: number = length - round;
  if (weight === 0 || span <= 0) return undefined;
  const angle: number = AutoMovieGeometryMath.radians(direction);
  const lateral: number = AutoMovieGeometryMath.cos(angle);
  const forward: number = AutoMovieGeometryMath.sin(angle);
  const project = ([x, y, z]: Point): AutoMovieVector2Tuple => [x * lateral + z * forward, y];
  const [run, rise] = project(chord);
  if (run <= 0) return undefined;
  const [from, to] = stations;
  const [x, y] = project(source(from));
  const [mx, my] = project(source((from + to) / 2));
  const [bx, by] = project(source(to));
  const dx: number = bx - x, dy: number = by - y;
  const square: number = dx * dx + dy * dy;
  if (square === 0) return undefined;
  const depth: number = ((my - y) * dx - (mx - x) * dy) / square;
  if (depth === 0) return undefined;
  const normal = AutoMovieGeometrySolidVector.unit([-rise * lateral, run, -rise * forward])!;
  // For 16 t² (1-t)² the peak first and second derivatives are
  // 16 sqrt(3) / 9 and 32. Retain radial order and keep the added
  // curvature within that of the adjacent neck round.
  const slope = Math.abs(rise) / AutoMovieGeometryMath.hypot(run, rise);
  const ordered = slope > 0 ? span * run / length * 9 / (16 * Math.sqrt(3) * slope) : Infinity;
  const lift = Math.sign(depth) * weight *
    Math.min(Math.abs(depth) * span, span * span / (32 * radius), ordered);
  const shift = AutoMovieGeometrySolidVector.scale(normal, 16 * lift);
  return (point, share) => {
    const t: number = (length * share - round) / span;
    if (t <= 0 || t >= 1) return point;
    const arc: number = t * (1 - t);
    return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(shift, arc * arc));
  };
}
