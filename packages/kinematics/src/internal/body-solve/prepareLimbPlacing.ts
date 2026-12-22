import {
  type AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryDenseLinearAlgebraOperations as Dense,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanLimb, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BODY_LIMBS } from "./BODY_LIMBS";
import type { IBodyHold } from "./IBodyHold";
import { turnRateRows } from "./turnRateRows";
import { turnVector } from "./turnVector";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
/** Metres and radians that count as nothing: a few hundred roundings of a place some metres off. */
const EXACT: number = Math3.pow(2, -42);
/** What a limb may still miss where rounding keeps it from coming nearer. */
const CLOSE: number = 1e-9;

/** The variables and the limits of one limb. */
interface ILimb {
  /** The flexion of the elbow or the knee. */
  readonly bend: number;
  /** Every other variable. */
  readonly others: readonly number[];
  readonly limits: readonly number[];
}

/**
 * Prepare the bringing of a limb to its place by its own joints.
 *
 * A curve through solved poses keeps a place to a fraction of a millimetre
 * between them, while a foot on the ground or a clasped hand stays where it is.
 * This takes the rest of the way, and moves nothing but the limb.
 *
 * The distance from the hip to the ankle fixes the angle of the knee by the law
 * of cosines, also where the leg is stretched and its slope is zero. What remains
 * is the direction and the attitude, five rows at most, which the other joints of
 * the limb take by Newton steps with the least change. Each step has to halve
 * what is missed, so it ends within a few.
 *
 * A limb that cannot reach the place, or not within its joint ranges, stays as it
 * was. Its place then counts as missed, and the search answers for it.
 */
export function prepareLimbPlacing(body: Solve.IArticulatedBody) {
  const { count, ranges, scales, variables } = body;
  const limbs = new Map((Object.keys(BODY_LIMBS) as AutoMovieHumanLimb[]).flatMap((limb): [AutoMovieHumanLimb, ILimb][] => {
    const [upper, lower, end] = BODY_LIMBS[limb];
    const bend: number = variables.findIndex(({ bone, axis }) => bone === lower && axis === 0);
    const own = ({ bone }: { readonly bone: unknown }): boolean => bone === upper || bone === lower || bone === end;
    return bend < 0 ? [] : [[limb, { bend, others: variables.flatMap((variable, i) => i !== bend && own(variable) ? [i] : []),
      limits: ranges.flatMap((range, i) => own(range) ? [i] : []) }]];
  }));
  const before: Float64Array = new Float64Array(ranges.length), after: Float64Array = new Float64Array(ranges.length);
  const row: Float64Array = new Float64Array(count);

  /**
   * @param pose The pose under the change. It shows the limb at its place afterwards.
   * @param change The change that the pose shows. It takes what the limb is moved by.
   * @param frame Where the hold belongs in the world.
   * @returns Whether it brought the limb further than film shows.
   */
  return function place(pose: Solve.IArticulatedPose, change: Float64Array, hold: IBodyHold, frame: Frame): boolean {
    const { bone, local, facing, target, attitude } = hold;
    const limb: ILimb | undefined = hold.limb === null ? undefined : limbs.get(hold.limb);
    if (!limb || !hold.exact || !(target || attitude)) return false;
    const { bend, others, limits } = limb;
    const [upper, lower] = BODY_LIMBS[hold.limb!];
    const kept: Float64Array = change.slice();
    // A bone whose attitude is given has its own origin at a known place, wherever the held point is on it.
    const wanted: Vector = attitude
      ? V.subtract(frame.position, Q.rotateVector(Q.multiply(frame.rotation, Q.inverse(facing)), local)) : frame.position;
    const point = (): Vector => attitude ? pose.frame(bone).position : pose.point(bone, local);
    const turned = (): Vector => attitude ? turnVector(frame.rotation, Q.multiply(pose.frame(bone).rotation, facing)) : { x: 0, y: 0, z: 0 };
    const missed = (): number => Math.hypot(target ? V.distance(point(), wanted) : 0, V.length(turned()));

    let off: number = missed();
    if (off <= EXACT) return false;
    const shown: boolean = (!!target && V.distance(pose.point(bone, local), frame.position) > Film.FILM_REFINEMENT)
      || V.length(turned()) > Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
    pose.range(1, before, 0);
    for (let last: number = Infinity; off > EXACT && off <= last / 2;) {
      last = off;
      if (target) bendTo();
      if (!turnTo()) break;
      off = missed();
    }
    pose.range(1, after, 0);
    if (off <= CLOSE && limits.every((i) => after[i]! <= Math.max(before[i]!, Rom.ROM_TOLERANCE))) return shown;
    change.set(kept);
    pose.move(change, 0);
    return false;

    /** Bend the elbow or the knee until the point is as far from the shoulder or the hip as its place. */
    function bendTo(): void {
      const knee: Vector = pose.frame(lower).position, hip: Vector = pose.frame(upper).position;
      const about: Vector = axisOf(bend);
      const near: Vector = V.subtract(hip, knee), far: Vector = V.subtract(point(), knee);
      const along: number = V.dot(about, near) * V.dot(about, far);
      const level: number = V.dot(near, far) - along, across: number = V.dot(near, V.cross(about, far));
      const least: number = Math.hypot(level, across);
      if (least === 0) return;
      const wide: number = (V.dot(near, near) + V.dot(far, far) - V.distance(hip, wanted) ** 2) / 2 - along;
      // From where it is stretched, a joint bends to the side of the growing angle.
      const angle: number = Math.atan2(-across, -level) + Math.acos(Math.min(1, Math.max(-1, -wide / least)));
      change[bend]! += (angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI))) / Q.DEG2RAD / scales[bend]!;
      pose.move(change, 0);
    }
    /** Turn the other joints towards the place and the attitude, and tell whether they have a way. */
    function turnTo(): boolean {
      const rows: number[][] = [], misses: number[] = [];
      if (target) {
        const at: Vector = point(), hip: Vector = pose.frame(upper).position;
        const away: Vector = V.normalize(V.subtract(at, hip));
        const least: Vector = AXES.reduce((a, b) => Math.abs(V.dot(b, away)) < Math.abs(V.dot(a, away)) ? b : a);
        const side: Vector = V.normalize(V.cross(away, least));
        for (const along of [side, V.cross(away, side)]) {
          row.fill(0);
          pose.pointSlope(bone, at, along, 1, row, 0);
          rows.push(others.map((i) => row[i]!));
          misses.push(-V.dot(along, V.subtract(at, wanted)));
        }
      }
      if (attitude) {
        const turn: Vector = turned();
        for (const [i, about] of turnRateRows(turn).entries()) {
          row.fill(0);
          pose.turnSlope(bone, about, Q.DEG2RAD, row, 0);
          rows.push(others.map((k) => row[k]!));
          misses.push(-(i === 0 ? turn.x : i === 1 ? turn.y : turn.z));
        }
      }
      const pushes: readonly number[] | null = Dense.solveDenseSystem(rows.map((a) => rows.map((b) =>
        a.reduce((sum, value, i) => sum + value * b[i]!, 0))), misses);
      if (!pushes) return false;
      for (const [k, i] of others.entries()) change[i]! += rows.reduce((sum, own, r) => sum + pushes[r]! * own[k]!, 0);
      pose.move(change, 0);
      return true;
    }
    /** The world axis of a turn, of length one. */
    function axisOf(variable: number): Vector {
      const [x, y, z] = AXES.map((axis) => {
        row.fill(0);
        pose.turnSlope(lower, axis, 1, row, 0);
        return row[variable]! / scales[variable]!;
      }) as [number, number, number];
      return { x, y, z };
    }
  };
}
