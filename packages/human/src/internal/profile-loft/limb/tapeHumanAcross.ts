import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions round the limb. The tape bends between them, so its length is that of the arcs over the chords. */
const TURNS: number = 36;
const ARC: number = Math.PI / TURNS / AutoMovieGeometryMath.sin(Math.PI / TURNS);
/** Way between two sections in bones, and the number of them after which a direction has no skin in the plane. */
const STEP: number = 0.04;
const REACH: number = 12;

/**
 * Tape round a tube, square to the bone at a place, in millimetres.
 *
 * Next to a bent joint the sections of a tube still lean, so none of them is the one that a tape
 * finds. In each direction the skin crosses the plane of the tape between two sections, on the
 * parabola through these and the next one.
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
  const rows: Map<number, readonly IPoint[]> = new Map();
  const read = (i: number, turn: number): IPoint => {
    let row: readonly IPoint[] | undefined = rows.get(i);
    if (!row) {
      row = Array.from({ length: TURNS }, (_, one): IPoint => {
        const off: AutoMovieVector3Tuple = V.sub(at(place + i * STEP, 360 * one / TURNS), origin);
        return { ahead: V.dot(off, along), x: V.dot(off, across), y: V.dot(off, other) };
      });
      rows.set(i, row);
    }
    return row[turn]!;
  };
  return ARC * tapeHumanPoints(Array.from({ length: TURNS }, (_, turn): [number, number] => {
    // From the place itself over the sections to the first one beyond the plane, however far the skin leans here.
    const back: boolean = read(0, turn).ahead > 0;
    let i: number = 0;
    while (Math.abs(i) < REACH && read(i, turn).ahead > 0 === back) i += back ? -1 : 1;
    const before: number = back ? i + 1 : i - 1;
    const middle: number = Math.abs(read(i, turn).ahead) < Math.abs(read(before, turn).ahead) ? i : before;
    return cross(read(middle - 1, turn), read(middle, turn), read(middle + 1, turn), middle === i ? before - i : i - before);
  }));
}

/**
 * Point on the plane of the parabola through three sections, between the middle one and the one on a side of it.
 * The parabola runs over the sections, since those on the inside of a bend lie as good as on each other along the bone.
 */
function cross(a: IPoint, b: IPoint, c: IPoint, side: number): [number, number] {
  const line = (of: (point: IPoint) => number): readonly [number, number, number] =>
    [of(b), (of(c) - of(a)) / 2, (of(c) + of(a)) / 2 - of(b)];
  const [off, slope, bend]: readonly [number, number, number] = line(({ ahead }) => ahead);
  const both: number = slope + (slope < 0 ? -1 : 1) * Math.sqrt(Math.max(0, slope * slope - 4 * bend * off));
  const near: number = off === 0 ? 0 : -2 * off / both;
  const way: number = near * side >= 0 && near * side <= 1 ? near : Math.max(-1, Math.min(1, -both / (2 * bend)));
  const at = ([value, first, second]: readonly [number, number, number]): number => value + way * (first + way * second);
  return [at(line(({ x }) => x)), at(line(({ y }) => y))];
}

/** Skin from the point of the bone: along it, and two ways across it. */
interface IPoint {
  readonly ahead: number;
  readonly x: number;
  readonly y: number;
}
