import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions round the limb. The tape bends between them, so its length is that of the arcs over the chords. */
const TURNS: number = 36;
const ARC: number = Math.PI / TURNS / AutoMovieGeometryMath.sin(Math.PI / TURNS);
/** Way between two sections and number of them on each side, in bones. A section that leans by 15 degrees lies within them. */
const STEP: number = 0.04;
const BESIDE: number = 3;

/**
 * Tape round a tube, square to the bone at a place, in millimetres.
 *
 * Next to a bent joint the sections of a tube still lean, so none of them is the one that a tape
 * finds. In each direction the skin crosses the plane of the tape where the parabola through the
 * three nearest sections does.
 *
 * @param joints Joints of the limb. The bone of the place runs from one of them to the next, and the last one goes on.
 */
export function tapeHumanAcross({ at }: Pick<IHumanLimbTube, "at">, joints: readonly AutoMovieVector3Tuple[], place: number): number {
  const bone: number = Math.min(joints.length - 2, Math.floor(place));
  const way: AutoMovieVector3Tuple = V.sub(joints[bone + 1]!, joints[bone]!);
  const along: AutoMovieVector3Tuple = V.unit(way)!;
  const origin: AutoMovieVector3Tuple = V.add(joints[bone]!, V.scale(way, place - bone));
  const across: AutoMovieVector3Tuple = V.unit(V.cross(along, Math.abs(along[0]) < 0.5 ? [1, 0, 0] : [0, 1, 0]))!;
  const other: AutoMovieVector3Tuple = V.cross(along, across);
  // Each section reads all its directions at once, because the lines of a tube are read once for a place.
  const rows: readonly (readonly IPoint[])[] = Array.from({ length: 2 * BESIDE + 1 }, (_, i) =>
    Array.from({ length: TURNS }, (__, turn): IPoint => {
      const off: AutoMovieVector3Tuple = V.sub(at(place + (i - BESIDE) * STEP, 360 * turn / TURNS), origin);
      return { ahead: V.dot(off, along), x: V.dot(off, across), y: V.dot(off, other) };
    }));
  return ARC * tapeHumanPoints(Array.from({ length: TURNS }, (_, turn): [number, number] => {
    const middle: number = Math.min(2 * BESIDE - 1, Math.max(1, nearestTo(rows, turn)));
    return cross(rows[middle - 1]![turn]!, rows[middle]![turn]!, rows[middle + 1]![turn]!);
  }));
}

/** The section whose skin in a direction lies nearest to the plane. */
function nearestTo(rows: readonly (readonly IPoint[])[], turn: number): number {
  return rows.reduce((best, row, i) => (Math.abs(row[turn]!.ahead) < Math.abs(rows[best]![turn]!.ahead) ? i : best), 0);
}

/** Point of the parabola through three points on the plane itself. */
function cross(a: IPoint, b: IPoint, c: IPoint): [number, number] {
  const share = (one: IPoint, two: IPoint, three: IPoint): number =>
    two.ahead * three.ahead / ((one.ahead - two.ahead) * (one.ahead - three.ahead));
  const [p, q, r]: [number, number, number] = [share(a, b, c), share(b, c, a), share(c, a, b)];
  return [p * a.x + q * b.x + r * c.x, p * a.y + q * b.y + r * c.y];
}

/** Skin from the point of the bone: along it, and two ways across it. */
interface IPoint {
  readonly ahead: number;
  readonly x: number;
  readonly y: number;
}
