import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import type { IVesselFaces } from "./IVesselFaces";
import { holdBelowAll } from "./holdBelowAll";

interface IProps {
  readonly faces: IVesselFaces;

  /** Metres of one unit of the faces along each axis. Absent, one metre. */
  readonly units?: readonly number[];

  /** Unit axis about which the vessel turns from upright, in its own axes. */
  readonly about: IAutoMovieVector3;

  /** Metres, in the axes of the vessel. */
  readonly lip: IAutoMovieVector3;

  /** The share of the room below the lip while a unit direction is up. */
  readonly holds: (up: IAutoMovieVector3) => number;
}

/** A tilt and the share that the room holds there. */
interface ITurn {
  readonly degrees: number;
  readonly held: number;
}

/**
 * Prepare the first tilt at which less than a share of the room stays below its lip.
 *
 * Between two tilts the normal of the level plane through the lip moves along an arc. The arc lies in the
 * triangle of its two ends and the crossing of their tangents. What is below the planes of these three is
 * therefore below every plane between them, and the room never holds less than its volume on the way. A
 * step in which this still suffices cannot lose the share. Any other step is halved, the earlier half first.
 *
 * So up to the step that bears the answer the room never loses more than the part `SHALLOW` of the share,
 * however briefly, and at the end of that step it holds less than the share. No step is left undecided: the
 * halving ends only at a proof or where no number lies between two tilts.
 *
 * Every point of the room passes the plane once in half a turn about a level axis, and at most twice about
 * any other. The volumes that separate steps lose therefore add up to at most two rooms. A step is halved only
 * when it can lose the allowed part, which bounds how many are halved at each width.
 */
export function prepareTilts({
  faces,
  units,
  about,
  lip,
  holds,
}: IProps): (share: number) => number {
  const { vertices, areas, volume }: IVesselFaces = faces;
  const point: IAutoMovieVector3 = units === undefined
    ? lip
    : { x: lip.x / units[0]!, y: lip.y / units[1]!, z: lip.z / units[2]! };
  const rounding: number = roundingOfHeld();
  const noise: number = Math.min(SHALLOW, rounding);
  const trig: Float64Array = new Float64Array(2);
  const depths: Float64Array = new Float64Array(vertices.length);
  const turns: (ITurn | undefined)[] = [];
  const floors: (number | undefined)[] = [];

  return (share) => {
    // A share smaller than the rounding still counts as matter.
    const kept: number = share - Math.min(noise, share / 2);
    let from: ITurn = turnOf(0);
    if (from.held < kept) return 0;
    for (let row: number = 1; row <= HALF_TURN / STEP; ++row) {
      const to: ITurn = turnOf(row);
      const lost: number | undefined = firstLoss(from, to, share, kept);
      if (lost !== undefined) return lost;
      from = to;
    }
    return HALF_TURN;
  };

  /** The first loss between two tilts of which the earlier one still holds the share. */
  function firstLoss(first: ITurn, last: ITurn, share: number, kept: number): number | undefined {
    // A step cannot be proven closer than both of its volumes are rounded.
    const least: number = share - share * SHALLOW - 2 * rounding;
    const stack: [from: ITurn, to: ITurn][] = [[first, last]];
    while (stack.length > 0) {
      const [from, to]: [ITurn, ITurn] = stack.pop()!;
      const width: number = to.degrees - from.degrees;
      if (to.held < kept) {
        if (width <= RESOLUTION) return crossing(from, to, share, kept);
      } else if (leastBetween(from.degrees, to.degrees) >= least) continue;
      const degrees: number = from.degrees + width / 2;
      if (degrees === from.degrees || degrees === to.degrees) continue;
      const middle: ITurn = read(degrees);
      // After a loss in the middle the later half cannot hold the first one.
      if (middle.held >= kept) stack.push([middle, to]);
      stack.push([from, middle]);
    }
    return undefined;
  }

  /**
   * The cut can change shape when a corner crosses the plane. Split the volume chord
   * at the nearest such change to the estimated loss. Interpolating corner depths
   * only chooses the probe. Its measured volume decides which side to use.
   */
  function crossing(from: ITurn, to: ITurn, share: number, kept: number): number {
    if (from.held <= share) return from.degrees;
    const estimate: number = interpolate(from, to, share);
    const start: IAutoMovieVector3 = inUnits(upAt(from.degrees));
    const end: IAutoMovieVector3 = inUnits(upAt(to.degrees));
    let split: number | undefined;
    for (let i: number = 0; i < vertices.length; i += 3) {
      const x: number = vertices[i]! - point.x;
      const y: number = vertices[i + 1]! - point.y;
      const z: number = vertices[i + 2]! - point.z;
      const a: number = start.x * x + start.y * y + start.z * z;
      const b: number = end.x * x + end.y * y + end.z * z;
      if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
        const angle: number = from.degrees + (to.degrees - from.degrees) * (a / (a - b));
        if (angle > from.degrees && angle < to.degrees &&
          (split === undefined || Math.abs(angle - estimate) < Math.abs(split - estimate)))
          split = angle;
      }
    }
    if (split === undefined) return estimate;
    const at: ITurn = read(split);
    return at.held < kept ? interpolate(from, at, share) : interpolate(at, to, share);
  }

  function interpolate(from: ITurn, to: ITurn, share: number): number {
    return from.degrees +
      (to.degrees - from.degrees) * Math.max(0, (from.held - share) / (from.held - to.held));
  }

  function turnOf(row: number): ITurn {
    return (turns[row] ??= read(row * STEP));
  }

  function read(degrees: number): ITurn {
    return { degrees, held: holds(upAt(degrees)) };
  }

  /** A share that the room holds at every tilt between two. */
  function leastBetween(from: number, to: number): number {
    const row: number | undefined = to - from === STEP ? from / STEP : undefined;
    const known: number | undefined = row === undefined ? undefined : floors[row];
    if (known !== undefined) return known;
    writeSineCosine(AutoMovieGeometryMath.radians((to - from) / 2), trig, 0);
    const stretch: number = 1 / trig[1]!;
    const planes: readonly IAutoMovieVector3[] =
      [upAt(from), upAt(to), upAt((from + to) / 2, stretch)].map(inUnits);
    const least: number = holdBelowAll(faces, planes, point, depths) / volume;
    if (row !== undefined) floors[row] = least;
    return least;
  }

  /**
   * What is up in the axes of the vessel, which the turn of the vessel turns the other way.
   *
   * @param stretch Factor on the part that turns. The tangents at both ends of a step cross at the inverse
   *   cosine of half its width.
   */
  function upAt(degrees: number, stretch: number = 1): IAutoMovieVector3 {
    // Both quarters use one angle, so a quarter and a half turn are exact.
    const acute: number = degrees > HALF_TURN / 2 ? HALF_TURN - degrees : degrees;
    writeSineCosine(AutoMovieGeometryMath.radians(acute), trig, 0);
    const upright: boolean = acute === HALF_TURN / 2;
    const sine: number = stretch * (upright ? 1 : trig[0]!);
    const level: number = stretch * (upright ? 0 : trig[1]!);
    const cosine: number = degrees > HALF_TURN / 2 ? -level : level;
    const along: number = about.y * (1 - cosine);
    return {
      x: about.x * along + sine * about.z,
      y: about.y * along + cosine,
      z: about.z * along - sine * about.x,
    };
  }

  /** The normal of the same plane in the units of the faces. */
  function inUnits(normal: IAutoMovieVector3): IAutoMovieVector3 {
    if (units === undefined) return normal;
    const x: number = normal.x * units[0]!;
    const y: number = normal.y * units[1]!;
    const z: number = normal.z * units[2]!;
    const length: number = hypotBinary64(x, y, z);
    return { x: x / length, y: y / length, z: z / length };
  }

  /** Rounding of a held share, from one unit for each face of a sum whose terms are areas times depths. */
  function roundingOfHeld(): number {
    let reach: number = 0;
    for (let v: number = 0; v < vertices.length; v += 3)
      reach = Math.max(
        reach,
        Math.abs(vertices[v]!) + Math.abs(vertices[v + 1]!) + Math.abs(vertices[v + 2]!),
      );
    // Depths are differences of heights, so they round by these and not by the distance from the lip.
    reach += Math.abs(point.x) + Math.abs(point.y) + Math.abs(point.z);
    let area: number = 0;
    for (const part of areas) area += Math.abs(part);
    return ((areas.length / 3) * Number.EPSILON * area * reach) / volume;
  }
}

/** Degrees over which a vessel tilts. */
const HALF_TURN: number = 180;

/** Degrees between two tilts that serve every share. */
const STEP: number = 5;

/** Degrees in which the first loss is found, below the half degree that a turn may miss. */
const RESOLUTION: number = STEP / 16;

/**
 * Part of the share that may be missing before the answer.
 *
 * What a level loses is its area times the way that it sinks. This part therefore lowers the level by at most
 * the same part of the mean depth of the contents. A part of the whole room would let a small rest run out
 * without a word. A smaller one halves more steps where the room holds just the share for a while.
 */
const SHALLOW: number = 1 / 1024;
