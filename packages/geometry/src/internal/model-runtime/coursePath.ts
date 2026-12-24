import type {
  IAutoMovieModelCourseOval,
  IAutoMovieModelCoursePath,
  IAutoMovieTransform,
} from "@automovie/interface";

import { of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import type { ICoursePath } from "./ICoursePath";

/**
 * Read a course of straights and arcs by the way along it.
 *
 * An oval is the closed path of two straights and two half circles that starts at the `-X`
 * side of its middle.
 */
export function coursePath(
  course: IAutoMovieModelCourseOval | IAutoMovieModelCoursePath,
): ICoursePath {
  if (course.type === "oval") {
    const { lap, radius } = course;
    if (radius <= 0 || lap < 2 * Math.PI * radius)
      throw new RangeError("An oval requires a turn radius and a lap of a full circle at least");
    const straight: number = lap / 2 - Math.PI * radius;
    const side = [
      ...(straight > 0 ? [{ length: straight }] : []),
      { radius, turn: 180 },
    ];
    return read([...side, ...side], true, true, -radius, -straight / 2);
  }
  return read(course.pieces, !!course.closed, course.turns ?? true, 0, 0);
}

function read(
  pieces: IAutoMovieModelCoursePath["pieces"],
  closed: boolean,
  turns: boolean,
  x: number,
  z: number,
): ICoursePath {
  const about: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const laid: ILaidPiece[] = [];
  const ways: number[] = [0];
  const start: readonly [number, number] = [x, z];
  let way: number = 0;
  let heading: number = 0;
  for (const piece of pieces) {
    const arc: boolean = "radius" in piece;
    const turn: number = "radius" in piece ? piece.turn : 0;
    const length: number = "radius" in piece
      ? (piece.radius * Math.abs(turn) * Math.PI) / 180
      : piece.length;
    if (!(length > 0))
      throw new RangeError("A piece of a path needs a length, or a radius and a turn");
    const laying: ILaidPiece = {
      way, x, z, heading, turn, length,
      radius: "radius" in piece ? piece.radius : 0,
    };
    laid.push(laying);
    const steps: number = arc ? Math.ceil(Math.abs(turn) / ARC) : 1;
    for (let i: number = 1; i <= steps; ++i) ways.push(way + (length * i) / steps);
    ({ x, z } = placeOn(laying, length));
    way += length;
    heading += turn;
  }
  if (laid.length === 0) throw new RangeError("A path needs a piece");
  if (closed) {
    const apart: number = Math.hypot(x - start[0], z - start[1]);
    const off: number = Math.abs(heading - 360 * Math.round(heading / 360));
    if (apart > ROUNDING * way || off > 360 * ROUNDING)
      throw new RangeError(
        `A closed path ends where it starts, and this one ends ${apart} m and ${off} degrees off`,
      );
  }
  return {
    length: way,
    closed,
    ways,
    at: (at): IAutoMovieTransform => {
      const next: number = laid.findIndex((one) => one.way > at);
      const piece: ILaidPiece = laid.at(next === -1 ? -1 : Math.max(0, next - 1))!;
      const on = placeOn(piece, at - piece.way);
      return of(
        { x: on.x, y: 0, z: on.z },
        about(turns ? piece.heading + (piece.turn * (at - piece.way)) / piece.length : 0),
      );
    },
  };
}

/** The place some way along a piece. */
function placeOn(
  { x, z, heading, turn, length, radius }: ILaidPiece,
  way: number,
): { x: number; z: number } {
  const from: number = (heading * Math.PI) / 180;
  if (turn === 0)
    return { x: x + way * Math.sin(from), z: z + way * Math.cos(from) };
  const to: number = from + (((turn * way) / length) * Math.PI) / 180;
  const side: number = Math.sign(turn) * radius;
  return {
    x: x + side * (Math.cos(from) - Math.cos(to)),
    z: z + side * (Math.sin(to) - Math.sin(from)),
  };
}

/** A piece where it lies on its path. */
interface ILaidPiece {
  /** Way at which it starts, metres. */
  readonly way: number;
  readonly x: number;
  readonly z: number;
  /** Direction in which it starts, degrees from `+Z` toward `+X`. */
  readonly heading: number;
  readonly turn: number;
  readonly length: number;
  readonly radius: number;
}

/**
 * Degrees of an arc for which one straight way stands. It lies off the arc by a five
 * hundredth of the radius, half a millimetre on a wheel of half a metre across.
 */
const ARC: number = 7.5;

/** Share of its length by which rounded sizes may keep a closed path from closing. */
const ROUNDING: number = 1e-6;
