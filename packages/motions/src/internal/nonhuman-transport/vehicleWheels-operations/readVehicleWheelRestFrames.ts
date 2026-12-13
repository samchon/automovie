import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieTransform,
} from "@automovie/interface";

/*
 * The road wheels of a vehicle on a trajectory: each wheel's signed roll along its
 * own path, its spin joint's value and its published spin cycle.
 *
 * Every point of the body turns about one centre on the rear (or driven)
 * axle's line, so a wheel's path length per metre of the trajectory point's is the
 * engine's `AutoMovieEngineMotionVehicle.rate` at the chassis's curvature, the
 * trajectory's curvature flipped on a reversed stretch because the chassis then
 * faces against its travel. On a grade the wheel climbs with the trajectory point,
 * so only the horizontal part scales: `hypot(rate cos θ, sin θ)` with `θ` the
 * grade's angle. Spin is the roll over the radius (`θ = s / r`), in degrees.
 */
/** Read rest frames in the entity sheet's bone order. */
export function readVehicleWheelRestFrames<Link extends string>(
  entity: IAutoMovieEntity<Link>,
): readonly IAutoMovieTransform[];
export function readVehicleWheelRestFrames<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  only: readonly Link[],
): readonly (IAutoMovieTransform | undefined)[];
export function readVehicleWheelRestFrames<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  only?: readonly Link[],
): readonly (IAutoMovieTransform | undefined)[] {
  const rig = AutoMovieEngineKinematics.prepareArticulatedRig(entity.rig);
  const frames = rig.demand(only).read();
  if (only?.length === 0) return [];
  const places: Map<Link, number> = new Map();
  for (const [index, bone] of rig.bones.entries()) places.set(bone, index);
  return entity.rig.bones.map(({ bone }) => frames[places.get(bone) ?? -1]);
}
