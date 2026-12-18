import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieErrorLocation,
  IAutoMovieMotionCoursePlacement,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionMoved,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import type { PrepareMovement } from "../PrepareMovement";
import { refuseMovement } from "../refuseMovement";

/**
 * Keep a root in the world or on a moving carrier.
 *
 * A point fixed on a turning frame moves at `v + w x r` and accelerates at
 * `a + alpha x r + w x (w x r)`. The carrier states no angular acceleration, so
 * the rates are closed only for an offset without length (MoveIt 2 `5399d29`,
 * `moveit_core/robot_state/src/attached_body.cpp`, for the fixed offset).
 *
 * @param course The placement and the movement that carries it.
 * @param location Where a finding lies.
 * @param prepare The movement service, which prepares one object once.
 * @returns The kept root, or the carrier's findings.
 */
export function preparePlacementCourse(
  { placement, carrier }: IAutoMovieMotionCoursePlacement,
  location: IAutoMovieErrorLocation,
  prepare: PrepareMovement,
): MovementResult<IMovementRoot> {
  if (carrier === undefined)
    return {
      success: true,
      value: {
        span: null,
        instants: [],
        at: (): IAutoMovieRigidTransform => copy(placement),
        rate: (): IAutoMovieMotionFrameSample => ({
          transform: copy(placement),
          velocity: AutoMovieCoreVector3.create(),
          angularVelocity: AutoMovieCoreVector3.create(),
          acceleration: AutoMovieCoreVector3.create(),
        }),
      },
    };
  const carried: ReturnType<PrepareMovement> = prepare(
    carrier,
    "$input.course.carrier",
  );
  if (!carried.success) return { ...carried, value: null };
  const body: IAutoMovieMotionMoved.IBody | undefined =
    carried.value.bodies.at(-1);
  if (body === undefined)
    return refuseMovement(
      {
        kind: "type",
        path: "$input.course.carrier",
        value: carrier.type,
        expected: "a movement with a body",
        reason: "The carrier moves no body.",
        fix: "Name a movement that moves an entity.",
        location,
      },
      null,
    );
  const bounded: boolean =
    Number.isFinite(body.start) || Number.isFinite(body.end);
  const root = (t: number): IAutoMovieRigidTransform =>
    body.root?.(t) ?? body.pose(t).root;
  const centred: boolean = AutoMovieCoreVector3.equals(
    placement.position,
    AutoMovieCoreVector3.create(),
  );
  return {
    ...carried,
    value: {
      span: bounded ? { start: body.start, end: body.end } : null,
      instants: body.instants,
      at: (t: number): IAutoMovieRigidTransform => seat(root(t)),
      rate: (t: number): IAutoMovieMotionFrameSample | null => {
        const sample: IAutoMovieMotionFrameSample | null = centred
          ? body.rate(t)
          : null;
        return sample === null
          ? null
          : { ...sample, transform: seat(sample.transform) };
      },
    },
  };

  function seat(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return AutoMovieCoreRigidTransform.prepareCompose(frame)(placement);
  }
}

function copy(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
  const position: IAutoMovieVector3 = { ...frame.position };
  return { position, rotation: { ...frame.rotation } };
}
