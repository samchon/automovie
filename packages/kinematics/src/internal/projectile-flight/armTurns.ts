import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProjectile,
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/**
 * The spin of a prop that turns with the arm and arrives after whole half turns.
 *
 * An arm that swings a point at `r` from its shoulder with the velocity `v`
 * turns at `r x v / r^2`. The flight takes the whole number of half turns
 * nearest to that rate, at least one, and spreads it evenly over its seconds.
 *
 * @returns The spin, or null where the pose has no arm or the prop leaves along it.
 */
export function armTurns(
  actor: Reader.ISubject,
  side: AutoMovieHumanSide,
  point: Vector,
  rotation: IAutoMovieQuaternion,
  velocity: Vector,
  seconds: number,
): Extract<IAutoMovieProjectile.IAttitude, { kind: "spin" }> | null {
  const upper: NonNullable<Reader.ISubject["bones"]>[number] | undefined = actor.bones?.[Index[`${side}UpperArm`]];
  if (!upper) return null;
  const arm: Vector = V.subtract(point, Rigid.preparePoint(actor.root)(upper.worldPosition));
  const turn: Vector = V.cross(arm, velocity);
  const speed: number = V.length(turn);
  if (speed === 0) return null;
  const rate: number = speed / V.dot(arm, arm);
  const halves: number = Math.max(1, Math.round(rate * seconds / Math.PI));
  return { kind: "spin", rotation, rate: 180 * halves / seconds,
    axis: Q.rotateVector(Q.inverse(rotation), V.scale(turn, 1 / speed)) };
}
