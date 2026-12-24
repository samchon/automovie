import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { ICurveKnot } from "../least-work/ICurveKnot";
import type { IPlaceState } from "../least-work/IPlaceState";
import { chainCurves } from "../least-work/chainCurves";
import { knotCurve } from "../least-work/knotCurve";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { poseBody } from "../least-work/poseBody";
import { readKnot } from "../least-work/readKnot";
import type { IRoller } from "./IRoller";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { fitClosest } from "./fitClosest";
import { placeCarried } from "./placeCarried";
import { placeFixed } from "./placeFixed";
import { sweptLink } from "./sweptLink";
import { touchRound } from "./touchRound";

/** Parts of a smooth piece at whose ends the direction is read first. */
const PARTS: number = 16;

/** Degrees between two neighbouring readings below which the nearer half turn is certain. */
const CERTAIN: number = 30;

/** Halvings between two readings after which a direction counts as one that jumps. */
const HALVINGS: number = 12;

/** Share of a piece by which a reading goes inward from an end at which nothing moves, and by which a rate is read. */
const INWARD: number = 1 / 4096;

/**
 * Lay the turn that a coordinate adds, so that a round side heads where its axis of steering
 * goes, or `null` where it trails behind that axis or nothing moves. A sentence says what is
 * missing.
 *
 * With the touch under the axis no slip tells the direction, because the turn moves nothing
 * there. The direction follows from the velocity of the axis alone: the round side rolls along
 * it, forward or backward, whichever is nearer. Where the axis stands, it turns on from the
 * direction that it had to the next one, and before the first way it stands ready for it.
 *
 * @param cuts Seconds at which the movement is not smooth, with both ends, rising.
 */
export function steerRoller(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { pair, steer }: IRoller,
  cuts: readonly number[],
): IAutoMovieStagedCurve | string | null {
  const { distance, angle, time } = staging.staging.tolerance;
  const { rig } = staging.bodies[pair.round.body]!;
  const { link, least, most } = rig.coordinates[steer]!;
  const width: number = 6 + rig.coordinates.length;
  const { add, addScaled, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { fromAxisAngleVector, inverse, rotateVector } = AutoMovieGeometryQuaternion;

  const look = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ILook | string => {
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    const flat: IPlaceState | string = placeFixed(
      staging,
      pieces,
      pair.flat,
      second,
      side,
      seen,
    );
    if (typeof flat === "string") return flat;
    const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      pair.round.body,
      second,
      side,
      seen,
    );
    if (typeof pose === "string") return pose;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      pose,
      want: { velocities: true, derivatives: Int32Array.of(pair.round.link) },
    });
    if (!swept.success) return swept.errors[0]!.reason;
    const change: Float64Array = swept.value.derivatives![0]!;
    const [x, y, z]: readonly number[] = [3, 4, 5].map(
      (row: number): number => change[row * width + 6 + steer]!,
    );
    const axis: IAutoMovieVector3 = rotateVector(inverse(flat.at.rotation), {
      x: x!,
      y: y!,
      z: z!,
    });
    const round: IPlaceState = placeSeenFrom(
      flat,
      placeCarried(sweptLink(swept.value, pair.round.link), {
        at: pair.round.transform,
        velocity: REST_VELOCITY,
      }),
    );
    const carrier: IPlaceState = placeSeenFrom(
      flat,
      sweptLink(swept.value, link),
    );
    const { arm, axis: rolls, up, level: [level, across] } = touchRound(
      pair,
      round,
    );
    const touch: IAutoMovieVector3 = add(round.at.position, arm);
    const { position } = carrier.at;
    const ground: IAutoMovieVector3 = addScaled(
      position,
      axis,
      dot(subtract(touch, position), up) / dot(axis, up),
    );
    const along = (one: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: dot(one, level),
      y: dot(one, up),
      z: dot(one, across),
    });
    const turning: IAutoMovieVector3 = scale(
      carrier.velocity.angular,
      AutoMovieGeometryMath.radians(1),
    );
    const velocity: IAutoMovieVector3 = add(
      carrier.velocity.linear,
      cross(turning, subtract(ground, position)),
    );
    return {
      axis: along(axis),
      rolls: along(rolls!),
      trail: length(subtract(touch, ground)),
      velocity: { ...along(velocity), y: 0 },
      value: pose.values[steer]!,
    };
  };
  /**
   * What is left of a turn when its search ends, degrees. A rate is read from three turns that lie
   * the share `INWARD` of a piece apart. What it lacks by this comes to `4 / 27` of the piece at each
   * end of a cubic, and all of it stays within a share of the tolerance of an angle.
   */
  const settled: number = (INWARD * angle) / 8;
  /** The turn nearest to a given one with which the round side rolls along the velocity. */
  const aim = ({ axis, rolls, velocity }: ILook, near: number): number => {
    let turn: number = near;
    for (let round: number = 0; round < PARTS; ++round) {
      const now: IAutoMovieVector3 = rotateVector(
        fromAxisAngleVector(scale(axis, AutoMovieGeometryMath.radians(turn))),
        rolls,
      );
      const beside: number = AutoMovieGeometryMath.degrees(
        AutoMovieGeometryMath.atan2(velocity.x, velocity.z) - AutoMovieGeometryMath.atan2(now.x, now.z),
      ) - 90;
      const off: number = beside - 180 * Math.round(beside / 180);
      turn += axis.y > 0 ? off : -off;
      if (Math.abs(off) <= settled) break;
    }
    return turn;
  };

  const first: ILook | string = look(cuts[0]!, "right");
  if (typeof first === "string") return first;
  if (first.trail > distance || cuts.length < 2) return null;
  const slow: number = distance / (cuts.at(-1)! - cuts[0]!);
  let near: number = 0;
  const parts: (IAutoMovieStagedCurve | null)[] = [];
  for (let index: number = 1; index < cuts.length; ++index) {
    const [start, end]: readonly [number, number] = [
      cuts[index - 1]!,
      cuts[index]!,
    ];
    const read = (second: number): ILook | string => look(
      second,
      second >= end ? "left" : "right",
    );
    const looks: (ILook | string)[] = Array.from(
      { length: PARTS + 1 },
      (_, part: number) => read(start + ((end - start) * part) / PARTS),
    );
    const missing: ILook | string | undefined = looks.find(
      (one): boolean => typeof one === "string",
    );
    if (typeof missing === "string") return missing;
    if (looks.every(
      (one): boolean => length((one as ILook).velocity) <= slow,
    )) {
      parts.push(null);
      continue;
    }
    const inward = (second: number): number => Math.min(
      Math.max(second, start + INWARD * (end - start)),
      end - INWARD * (end - start),
    );
    /** Turns that are known along the piece, so that each reading finds its half turn. */
    const known: (readonly [second: number, turn: number])[] = [];
    const walk = (to: number, depth: number): string | null => {
      const there: ILook | string = read(inward(to));
      if (typeof there === "string") return there;
      if (length(there.velocity) === 0) return null;
      const turn: number = aim(there, near);
      const from: readonly [number, number] | undefined = known.at(-1);
      if (
        from !== undefined &&
        Math.abs(turn - near) > CERTAIN &&
        depth < HALVINGS
      )
        return walk((from[0] + to) / 2, depth + 1) ??
        walk(to, depth + 1);
      known.push([to, turn]);
      near = turn;
      return null;
    };
    for (let part: number = 0; part <= PARTS; ++part) {
      const fault: string | null = walk(
        start + ((end - start) * part) / PARTS,
        0,
      );
      if (fault !== null) return fault;
    }
    const turnAt = (second: number): number | string => {
      const there: ILook | string = read(inward(second));
      if (typeof there === "string") return there;
      const above: number = known.findIndex(([at]): boolean => at >= second);
      const close: number = above < 0 ? known.at(-1)![1] : above === 0 ? known[0]![1]
        : known[above - 1]![1] + ((known[above]![1] - known[above - 1]![1]) * (second - known[above - 1]![0])) / (known[above]![0] - known[above - 1]![0]);
      const turn: number = length(there.velocity) === 0
        ? close
        : aim(there, close);
      return Math.min(Math.max(there.value + turn, least), most) - there.value;
    };
    const step: number = INWARD * (end - start);
    const laid = fitClosest("scalar", (second: number): ICurveKnot | string => {
      // Both readings lie within the piece, and at an end the three of a parabola do.
      const at: readonly number[] = second - start < step ? [0, step, 2 * step] : end - second < step ? [0, -step, -2 * step] : [0, step, -step];
      const turns: (number | string)[] = at.map((one: number) => turnAt(second + one));
      const fault: number | string | undefined = turns.find((one): boolean => typeof one === "string");
      if (typeof fault === "string") return fault;
      const [here, one, two] = turns as number[];
      const rate: number = at[2] === -at[1]! ? (one! - two!) / (2 * step) : (4 * one! - two! - 3 * here!) / (2 * at[1]!);
      return { second, value: [here!], rate: [rate] };
    }, [start, end], angle / 4, time);
    if (typeof laid === "string") return laid;
    parts.push(laid.curve);
  }
  if (parts.every((part): boolean => part === null)) return null;

  const laid: IAutoMovieStagedCurve[] = parts.map((
    part,
    index: number,
  ): IAutoMovieStagedCurve => {
    if (part !== null) return part;
    const before: IAutoMovieStagedCurve | null | undefined = parts.slice(0, index).filter((
      one,
    ): boolean => one !== null).at(-1);
    const behind: IAutoMovieStagedCurve | null | undefined = parts.slice(index).find((
      one,
    ): boolean => one !== null);
    // Several pieces of one stand share its way.
    let [from, to]: [number, number] = [index, index + 1];
    while (from > 0 && parts[from - 1] === null) --from;
    while (to < parts.length && parts[to] === null) ++to;
    const [start, end]: readonly [number, number] = [cuts[from]!, cuts[to]!];
    const left: ICurveKnot | null = before ? readKnot(before, start, "left") : null;
    const right: ICurveKnot | null = behind ? readKnot(behind, end, "right") : null;
    const still = (one: ICurveKnot, second: number): ICurveKnot => ({ second, value: one.value, rate: [0] });
    const whole: IAutoMovieStagedCurve = left !== null && right !== null
      ? knotCurve("scalar", [left, right])
      : knotCurve("scalar", [still((left ?? right)!, start), still((left ?? right)!, end)]);
    return knotCurve("scalar", [cuts[index]!, cuts[index + 1]!].map((
      second: number,
    ): ICurveKnot => readKnot(whole, second, second >= end ? "left" : "right")));
  });
  return chainCurves(laid);
}

/** The axis of steering and what moves there at one second. `y` runs along the normal of the touch, `x` and `z` along its plane. */
interface ILook {
  /** Unit axis of the coordinate. */
  readonly axis: IAutoMovieVector3;

  /** Axis about which the round side rolls, as the movement turns it. */
  readonly rolls: IAutoMovieVector3;

  /** Along the plane from where that axis meets it to where the round side touches, metres. */
  readonly trail: number;

  /** Velocity of the point where the axis meets the plane, metres per second. */
  readonly velocity: IAutoMovieVector3;

  /** Value of the coordinate in the movement. */
  readonly value: number;
}
