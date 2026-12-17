import type {
  IAutoMovieModelEllipticArc,
  IAutoMovieModelOutlinePoint,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { ANGULAR } from "./divideModelArc";
import { sizeModelArc } from "./sizeModelArc";

/** An elliptic arc with both its semi-axes. */
interface IModelSizedArc extends IAutoMovieModelEllipticArc {
  readonly radii: IAutoMovieProfilePoint;
}

/** One equally spaced line across an outline: where it enters and leaves. */
export interface IModelChord {
  /** Its constant coordinate. */
  readonly at: number;

  /** The lower end of the other coordinate. */
  readonly low: number;

  /** Its upper end. */
  readonly high: number;
}

/**
 * Lines along Y at equal steps across a convex outline, cut where they meet it.
 *
 * Each line is intersected with every edge of the outline and keeps the part
 * inside, as `Geom2dHatch_Hatcher::Trim` of OCCT `e9852726ce`
 * (`src/Geom2dHatch/Geom2dHatch_Hatcher.cxx`) trims a hatching line. Elliptic
 * arcs are met on the ellipse itself. The steps are those of `GridLocations` of
 * build123d `fce780c8c0` (`src/build123d/build_common.py`) between the outline's
 * two extremes, which hold no line themselves.
 *
 * @param count Lines, a whole number.
 */
export function crossModelOutline(
  outline: readonly IAutoMovieModelOutlinePoint[],
  count: number,
): IModelChord[] {
  const arcs: IModelSizedArc[] = [];
  const ends: IAutoMovieProfilePoint[] = [];
  for (const point of outline)
    if ("center" in point) {
      const arc: IModelSizedArc = { ...point, radii: sizeModelArc(point.radii) };
      arcs.push(arc);
      ends.push(pointOfArc(arc, arc.from), pointOfArc(arc, arc.to));
    } else if ("part" in point)
      throw new Error("its outline holds an anchor that is not placed");
    else ends.push(point);
  const reach: number[] = [
    ...ends.map(({ x }: IAutoMovieProfilePoint): number => x),
    ...arcs.flatMap((arc: IModelSizedArc): number[] =>
      [0, 180]
        .filter((angle: number): boolean => covers(arc, angle))
        .map((angle: number): number => pointOfArc(arc, angle).x),
    ),
  ];
  const min: number = Math.min(...reach);
  const max: number = Math.max(...reach);
  return Array.from({ length: count }, (_: unknown, i: number): IModelChord => {
    const at: number = min + ((max - min) * (i + 1)) / (count + 1);
    const met: number[] = [
      ...arcs.flatMap((arc: IModelSizedArc): number[] =>
        crossArc(arc, at),
      ),
      ...ends.flatMap((a: IAutoMovieProfilePoint, k: number): number[] =>
        crossEdge(a, ends[(k + 1) % ends.length]!, at),
      ),
    ];
    return { at, low: Math.min(...met), high: Math.max(...met) };
  });
}

/** An outline mirrored across the line `x = y`, where rows stand as columns. */
export function transposeModelOutline(
  outline: readonly IAutoMovieModelOutlinePoint[],
): IAutoMovieModelOutlinePoint[] {
  return outline.map((point): IAutoMovieModelOutlinePoint => {
    if ("part" in point) return point;
    if (!("center" in point)) return { x: point.y, y: point.x };
    const radii: IAutoMovieProfilePoint = sizeModelArc(point.radii);
    return {
      ...point,
      center: { x: point.center.y, y: point.center.x },
      radii: { x: radii.y, y: radii.x },
      from: 90 - point.from,
      to: 90 - point.to,
    };
  });
}

/** The heights at which an ellipse's arc meets the line `x = at`. */
function crossArc(arc: IModelSizedArc, at: number): number[] {
  const cosine: number = (at - arc.center.x) / arc.radii.x;
  if (Math.abs(cosine) > 1) return [];
  const angle: number = Math.acos(cosine) / DEG2RAD;
  const sine: number = Math.sqrt(1 - cosine * cosine);
  return [1, -1]
    .filter((side: number): boolean => covers(arc, side * angle))
    .map((side: number): number => arc.center.y + side * arc.radii.y * sine);
}

/**
 * The heights at which a straight edge meets the line `x = at`. An edge along
 * the line is met at both its ends by its neighbours.
 */
function crossEdge(
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
  at: number,
): number[] {
  if (a.x === b.x || at < Math.min(a.x, b.x) || at > Math.max(a.x, b.x))
    return [];
  return [a.y + ((b.y - a.y) * (at - a.x)) / (b.x - a.x)];
}

/** Whether an angle in degrees lies on an arc, within OCCT's angular precision. */
function covers(arc: IAutoMovieModelEllipticArc, angle: number): boolean {
  const low: number = Math.min(arc.from, arc.to);
  const span: number = Math.abs(arc.to - arc.from);
  const past: number = (((angle - low) % 360) + 360) % 360;
  const slack: number = ANGULAR / DEG2RAD;
  return past <= span + slack || past >= 360 - slack;
}

function pointOfArc(
  { center, radii }: IModelSizedArc,
  degrees: number,
): IAutoMovieProfilePoint {
  return {
    x: center.x + radii.x * Math.cos(degrees * DEG2RAD),
    y: center.y + radii.y * Math.sin(degrees * DEG2RAD),
  };
}
