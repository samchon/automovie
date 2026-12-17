import {
  AutoMovieCoreMotionSail,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCoursePlaning,
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { locateMovementFindings } from "../locateMovementFindings";

/**
 * Plane straight ahead at the hull's running trim and rise.
 *
 * Savitsky's equilibrium (1964, Marine Technology 1:71) through
 * `AutoMovieCoreMotionSail.plane`, after OpenPlaning,
 * `PlaningBoat.get_steady_trim`. The kernel refuses a speed outside planing's
 * range and a trim that porpoises.
 *
 * @param course The hull and its speed.
 * @param location Where a finding lies.
 * @param start The film second the hull passes its still frame.
 * @returns The root, which has no clock of its own.
 */
export function preparePlaningCourse(
  course: IAutoMovieMotionCoursePlaning,
  location: IAutoMovieErrorLocation,
  start: number,
): MovementResult<IMovementRoot> {
  const { type: _type, placement, ...hull }: IAutoMovieMotionCoursePlaning = course;
  const planing: ReturnType<typeof AutoMovieCoreMotionSail.plane> =
    locateMovementFindings(
      AutoMovieCoreMotionSail.plane(hull),
      "$input.course",
      location,
    );
  if (!planing.success) return planing;
  const still: IAutoMovieRigidTransform = placement ?? {
    position: AutoMovieCoreVector3.create(),
    rotation: AutoMovieCoreQuaternion.identity(),
  };
  const place: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareCompose(still);
  const { rise, trim }: AutoMovieCoreMotionSail.IPlaning = planing.value;
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareFromEuler()({
    x: -trim,
    y: 0,
    z: 0,
    order: "YXZ",
  });
  const velocity: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    still.rotation,
    { x: 0, y: 0, z: course.speed },
  );
  const at = (t: number): IAutoMovieRigidTransform =>
    place({
      position: { x: 0, y: rise, z: course.speed * (t - start) },
      rotation: { ...rotation },
    });
  return {
    ...planing,
    value: {
      span: null,
      instants: [],
      at,
      rate: (t: number): IAutoMovieMotionFrameSample => ({
        transform: at(t),
        velocity: { ...velocity },
        angularVelocity: AutoMovieCoreVector3.create(),
        acceleration: AutoMovieCoreVector3.create(),
      }),
    },
  };
}
