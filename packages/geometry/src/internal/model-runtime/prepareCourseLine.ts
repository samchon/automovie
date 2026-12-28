import type {
  IAutoMovieModelCourseOval,
  IAutoMovieModelCoursePath,
} from "@automovie/interface";

import { hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";

/** Lay out every piece once. The resulting pitch line can carry points or rigid links. */
export function prepareCourseLine(
  course: IAutoMovieModelCourseOval | IAutoMovieModelCoursePath,
): ICourseLine {
  if (course.type === "oval") {
    const { lap, radius } = course;
    if (radius <= 0 || lap < 2 * Math.PI * radius)
      throw new RangeError("An oval requires a turn radius and a lap of a full circle at least");
    const straight: number = lap / 2 - Math.PI * radius;
    const side = [
      ...(straight > 0 ? [{ length: straight }] : []),
      { radius, turn: 180 },
    ];
    return lay([...side, ...side], true, true, -radius, -straight / 2);
  }
  return lay(course.pieces, !!course.closed, course.turns ?? true, 0, 0);
}

function lay(
  pieces: IAutoMovieModelCoursePath["pieces"],
  closed: boolean,
  turns: boolean,
  x: number,
  z: number,
): ICourseLine {
  const laid: ILaidPiece[] = [];
  const ways: number[] = [0];
  const start: readonly [number, number] = [x, z];
  let way: number = 0;
  let heading: number = 0;
  let { sine, cosine }: IFacing = facingOf(heading);
  for (const piece of pieces) {
    const arc: boolean = "radius" in piece;
    const turn: number = "radius" in piece ? piece.turn : 0;
    const length: number = "radius" in piece
      ? (piece.radius * Math.abs(turn) * Math.PI) / 180
      : piece.length;
    if (!(length > 0))
      throw new RangeError("A piece of a path needs a length, or a radius and a turn");
    const laying: ILaidPiece = {
      way,
      x,
      z,
      heading,
      sine,
      cosine,
      turn,
      length,
      radius: "radius" in piece ? piece.radius : 0,
    };
    laid.push(laying);
    const steps: number = arc ? Math.ceil(Math.abs(turn) / ARC) : 1;
    for (let i: number = 1; i <= steps; ++i)
      ways.push(way + (length * i) / steps);
    ({ x, z } = placeOn(laying, length));
    way += length;
    if (turn !== 0) {
      heading += turn;
      ({ sine, cosine } = facingOf(heading));
    }
  }
  if (laid.length === 0) throw new RangeError("A path needs a piece");
  if (closed) {
    const apart: number = hypotBinary64(x - start[0], z - start[1]);
    const off: number = Math.abs(nearestCycle(heading, 0, 360));
    if (apart > CLOSES * way || off > 360 * CLOSES)
      throw new RangeError(
        `A closed path ends where it starts, and this one ends ${apart} m and ${off} degrees off`,
      );
  }
  let minRadius: number = Infinity;
  for (const piece of laid)
    if (piece.radius > 0 && piece.radius < minRadius) minRadius = piece.radius;
  return { way, ways, closed, turns, minRadius, placeAt, pieceAt };

  /** The place at a way. Before the start and beyond the end the path goes straight on. */
  function placeAt(at: number): IOnPath {
    if (at < 0) {
      const [first] = laid;
      return placeOn({ ...first!, turn: 0 }, at);
    }
    if (at > way)
      return placeOn(
        { way, x, z, heading, sine, cosine, turn: 0, length: 1, radius: 0 },
        at - way,
      );
    const piece: ILaidPiece = pieceAt(at);
    return placeOn(piece, at - piece.way);
  }

  /** The piece on which a way lies, the first or the last one beyond the ends. */
  function pieceAt(at: number): ILaidPiece {
    let first: number = 0;
    let end: number = laid.length;
    while (first + 1 < end) {
      const middle: number = Math.floor((first + end) / 2);
      if (laid[middle]!.way > at) end = middle;
      else first = middle;
    }
    return laid[first]!;
  }
}

interface ICourseLine {
  readonly way: number;
  readonly ways: readonly number[];
  readonly closed: boolean;
  readonly turns: boolean;
  readonly minRadius: number;
  placeAt(at: number): IOnPath;
  pieceAt(at: number): ILaidPiece;
}

/** A place on a path and the direction of the path there, degrees from `+Z` toward `+X`. */
interface IOnPath extends IFacing {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

/** The place some way along a piece. */
function placeOn(
  { x, z, heading, sine, cosine, turn, length, radius }: ILaidPiece,
  way: number,
): IOnPath {
  if (turn === 0)
    return { x: x + way * sine, z: z + way * cosine, heading, sine, cosine };
  const now: number = heading + (turn * way) / length;
  const to: IFacing = facingOf(now);
  const side: number = Math.sign(turn) * radius;
  return {
    x: x + side * (cosine - to.cosine),
    z: z + side * (to.sine - sine),
    heading: now,
    ...to,
  };
}

function facingOf(heading: number): IFacing {
  writeSineCosine((heading * Math.PI) / 180, FACING, 0);
  return { sine: FACING[0]!, cosine: FACING[1]! };
}

/** Holds one sine and cosine from their writing until they are read, within `facingOf`. */
const FACING: Float64Array = new Float64Array(2);

/** Sine and cosine of a direction. */
interface IFacing {
  readonly sine: number;
  readonly cosine: number;
}

/** A piece where it lies on its path, with the sine and cosine of the direction in which it starts. */
interface ILaidPiece extends IFacing {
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

/** Share of its length by which the sizes that an author rounds may keep a closed path from closing. */
const CLOSES: number = 1e-6;
