import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareHumanPerformanceHand } from "../prepareHumanPerformanceHand";
import type { Hand } from "./Hand";
import type { IHandSpan } from "./IHandSpan";
import { prepareCoordinates } from "./prepareCoordinates";

/**
 * A hand span's hand trajectory: the holder's displayed grip socket frame over
 * the span.
 *
 * The frame is carried as three points a hand length apart: the socket, and the
 * socket moved along the frame's `+X` and `+Z` by the holder's hand length.
 * Their nine coordinates are knotted by AutoKnots (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanAdaptiveKnots`) to the arm solver's own
 * millimetre. A read takes the socket and the frame the two axes span,
 * orthonormalized (Gram-Schmidt). Action and overlay boundaries separate
 * independently fitted trajectories, which meet at the same sampled frame with
 * zero fitted rates.
 */
export function prepareHand(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  span: IHandSpan,
  displayed: boolean,
  oppositeTransfers: readonly number[],
): Hand {
  // A hand that holds its prop from before the film is shown from the film's
  // first second.
  const start: number = Math.max(0, span.start);
  const { end, subject, side }: IHandSpan = span;
  const read: ReturnType<typeof prepareHumanPerformanceHand> =
    prepareHumanPerformanceHand(self, subject, side);
  if (end <= start) {
    const frame: IAutoMovieRigidTransform = read(start);
    return (): IAutoMovieRigidTransform => ({
      position: { ...frame.position },
      rotation: { ...frame.rotation },
    });
  }
  // MoveIt 5399d299, attached_body.cpp::computeTransform, composes the
  // fixed link-local pose with the actual parent link transform.
  if (displayed)
    return (t, carrierBones): IAutoMovieRigidTransform =>
      read(Math.min(end, Math.max(start, t)), carrierBones);
  const length: number = person.performer.body.measure.hand;
  const handoffs: readonly number[] = span.props
    .flatMap((prop: number) =>
      self.props[prop]!.grips!.flatMap(({ start: from, end: to }): number[] => [
        from,
        to,
      ]),
    )
    .concat(oppositeTransfers)
    // An implement must meet a launched object at the solved impact frame.
    .concat(
      [...person.segments, ...person.overlays].flatMap(
        ({ motion, offset }: IAutoMovieMotionHumanSegment): number[] =>
          motion.launches.map(
            ({ time }: IAutoMovieMotionPropLaunch): number => offset + time,
          ),
      ),
    )
    .filter((time: number): boolean => span.start < time && time < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (time: number, i: number, all: readonly number[]): boolean =>
        time !== all[i - 1],
    );
  // Position and two frame axes, with a Euclidean millimetre budget.
  function coordinates(t: number): readonly number[] {
    const frame: IAutoMovieRigidTransform = read(t);
    const x: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
        x: length,
        y: 0,
        z: 0,
      }),
    );
    const z: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 0,
        z: length,
      }),
    );
    return [
      frame.position.x,
      frame.position.y,
      frame.position.z,
      x.x,
      x.y,
      x.z,
      z.x,
      z.y,
      z.z,
    ];
  }
  const position: (t: number) => readonly number[] = prepareCoordinates(
    person,
    start,
    end,
    coordinates,
    handoffs,
  );
  return (t: number): IAutoMovieRigidTransform => {
    const v: readonly number[] = position(Math.min(end, Math.max(start, t)));
    const origin: IAutoMovieVector3 = { x: v[0]!, y: v[1]!, z: v[2]! };
    const xAxis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract({ x: v[3]!, y: v[4]!, z: v[5]! }, origin),
    );
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      { x: v[6]!, y: v[7]!, z: v[8]! },
      origin,
    );
    const zAxis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        toward,
        AutoMovieCoreVector3.scale(
          xAxis,
          AutoMovieCoreVector3.dot(toward, xAxis),
        ),
      ),
    );
    return {
      position: origin,
      rotation: AutoMovieCoreMath.quaternionFromBasis(
        xAxis,
        AutoMovieCoreVector3.cross(zAxis, xAxis),
        zAxis,
      ),
    };
  };
}
