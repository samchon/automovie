import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieQuaternion as Quaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { placesOfHold } from "../contact-resting/placesOfHold";
import type { IMoving } from "../frame-moving/IMoving";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeTo } from "../frame-moving/relativeTo";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { offsetFrame } from "../staging-reading/offsetFrame";

/**
 * Read a support in world axes. The relation measures its second frame in its
 * first. Its offset therefore follows the rotation of the first frame even
 * when that is the site on the moving body.
 *
 * A direction kept from a moment up to `known` has the value of that moment. One kept from
 * later says nothing yet about where the body goes, so it counts as free.
 *
 * @param known The second up to which `pieces` are given and no longer looked for.
 */
export function supportAnchor(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  relation: number,
  known: number,
): IAutoMovieStagingResult<ISupport | null> {
  const { staging, schedule: { seconds }, reads } = timed;
  const [a, b] = staging.statements[relation]!.frames;
  if (!a || !b) return { success: true, value: null };
  const first = a.type === "fixed" && a.body === body;
  const [own, anchor] = first ? [a, b] : [b, a];
  if (
    own.type !== "fixed" ||
    own.body !== body ||
    own.link < 0 ||
    ownersOfFrame(anchor).includes(body)
  )
    return { success: true, value: null };
  const hold = placesOfHold(staging, relation);
  const shift = { x: 0, y: 0, z: 0 };
  const turn: Float64Array = new Float64Array(6);
  const { statement } = staging.statements[relation]!;
  let turns: boolean = statement.type === "relation" &&
    statement.meet === "frames";
  const open: Vector[] = [];
  const had: Map<number, Float64Array> = new Map();
  for (const [index, name] of Reading.DIRECTION_NAMES.entries()) {
    const one = hold[name];
    if (one === undefined) continue;
    let value: number | null = one.type === "held" && typeof one.value === "number"
      ? one.value
      : null;
    if (one.type === "kept") {
      const moment: number | undefined = reads.statements[relation]!.values.find(
        ({ of }) => of.type === "direction" && of.direction === name,
      )?.moment;
      if (moment !== undefined && seconds[moment]! <= known) {
        let six: Float64Array | undefined = had.get(moment);
        if (six === undefined) {
          const second: number = seconds[moment]!;
          const placed = frameMotion(
            timed,
            pieces,
            [a, b],
            second,
            second === seconds[0] ? "right" : "left",
          );
          if (!placed.success) return placed;
          six = directionsBetween(placed.value[0]!.at, placed.value[1]!.at);
          had.set(moment, six);
        }
        value = six[index]!;
      }
    }
    if (name === "x" || name === "y" || name === "z") {
      if (value === null) open.push({ x: 0, y: 0, z: 0, [name]: 1 });
      else shift[name] = first ? -value : value;
    } else if (value === null) turns = false;
    else turn[index] = value;
  }
  const { rotation } = frameFromDirections(turn);
  const facing: Quaternion = first ? AutoMovieGeometryQuaternion.inverse(rotation) : rotation;
  const attitude: Quaternion | null = turns
    ? AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          facing,
          AutoMovieGeometryQuaternion.inverse(own.transform.rotation),
        ),
      )
    : null;
  const separation: number = V.length(shift);
  // For a rigid reversed relation, express the negative offset in the
  // bearer's axes. The unknown pose of the supported link is not an input.
  const rigid: boolean = turns && open.length === 0;
  const offset: Vector = rigid && first ? AutoMovieGeometryQuaternion.rotateVector(facing, shift) : shift;
  const turnsWithOwn: boolean = first && !rigid && (separation > 0 || open.length > 0);
  return {
    success: true,
    value: {
      own,
      anchor,
      separation: open.length ? null : separation,
      turns,
      ...(rigid && statement.type === "relation" && {
        bind: (target: IAutoMovieResolvedFrameFixed): IAutoMovieResolvedFrame =>
          offsetFrame(
            anchor,
            first ? statement.b : statement.a,
            Rigid.prepareCompose({ position: offset, rotation: facing })(relativeTo(own.transform, target.transform)),
          ),
      }),
      frames: turnsWithOwn ? [anchor, own] : [anchor],
      read: ([bearer, site]) => {
        const frame: IMoving = turnsWithOwn ? site! : bearer!;
        const rotate = (vector: Vector): Vector =>
          AutoMovieGeometryQuaternion.rotateVector(frame.at.rotation, vector);
        const arm: Vector = rotate(offset);
        const free: readonly Vector[] = open.map(rotate);
        return {
          position: V.add(bearer!.at.position, arm),
          velocity: speedOfPoint({ linear: bearer!.velocity.linear, angular: frame.velocity.angular }, arm),
          rotation: attitude && AutoMovieGeometryQuaternion.multiply(bearer!.at.rotation, attitude),
          angular: bearer!.velocity.angular,
          open: free,
          // A projection onto a free axis leaves the requested direction open.
          holds: (direction) => free.every((axis) => Math.abs(V.dot(direction, axis)) <= ACROSS),
        };
      },
    },
  };
}

/** The site of a body and the frame that fixes some of its coordinates. */
interface ISupport {
  readonly own: IAutoMovieResolvedFrameFixed;
  readonly anchor: IAutoMovieResolvedFrame;
  /** Distance between the sites, metres, or null when a translation is free. */
  readonly separation: number | null;
  /** Whether the relation holds the attitude of the own link. */
  readonly turns: boolean;
  /** Re-express another frame of this link in the bearer when all six coordinates are held. */
  readonly bind?: (target: IAutoMovieResolvedFrameFixed) => IAutoMovieResolvedFrame;
  /** What `read` takes: the anchor, and the own site only where the offset lies in its axes. */
  readonly frames: readonly IAutoMovieResolvedFrame[];
  readonly read: (placed: readonly IMoving[]) => {
    readonly position: Vector;
    readonly velocity: Vector;
    /** Attitude of the link that carries the own site, or null when a turn is free. */
    readonly rotation: Quaternion | null;
    /** Degrees per second with which that attitude turns. */
    readonly angular: Vector;
    /** Unit directions in the world along which the relation leaves the place free. */
    readonly open: readonly Vector[];
    readonly holds: (direction: Vector) => boolean;
  };
}

/**
 * Part of a unit direction along a free axis within which the two are square to each other.
 *
 * Turning unit vectors rounds them by about 1e-15, and a free slide of a metre carries a point
 * by less than a micrometre along such a direction.
 */
const ACROSS: number = 1e-6;
