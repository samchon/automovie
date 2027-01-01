import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieRigidTransform } from "@automovie/interface";

import { findPieces } from "../pose-joining/findPieces";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import { IContactMotion } from "./IContactMotion";
import type { IMovementSource } from "./IMovementSource";
import { prepareCarriers } from "./prepareCarriers";
import { placeRelationSide } from "./placeRelationSide";
import { preparePhasePlacing } from "./preparePhasePlacing";

/**
 * Read the original frame at the requested limit, including a change of holder.
 *
 * @param given Where that frame is read. The reader weighs for itself, each rig once, where nobody
 *   does it for this source.
 */
export function prepareContactTransport(
  law: IContactMotion.ITransport,
  interval: IAutoMovieMotionInterval,
  given: IMovementSource = law,
): IContactMotion.Read {
  if (law.prepared) return law.prepared;
  let lookup: ReturnType<typeof findPieces.prepare> | undefined;
  const source: IMovementSource = {
    ...given,
    weigh: given.weigh ?? prepareWeights(),
    lookup: given.lookup ?? (() => (lookup ??= findPieces.prepare(given.pieces))),
    heldFrames: given.heldFrames ?? new Map(),
    carriersAt: given.carriersAt ?? prepareCarriers(given),
  };
  const producer = "AutoMovieKinematicsContactReading.read";
  // A supplied placement can refuse a speed request even when its pose exists.
  // Our own sweep always supplies velocities on a successful rated fixed link.
  const fixed = law.frame.type === "fixed" && !("placingAt" in law) && !("placingAt" in given);
  const placing = source.placingAt ?? preparePhasePlacing(
    producer, law.staging, law.pieces, !fixed, undefined, undefined, undefined, source.lookup?.().byBody,
  );
  const back = law.turns ? AutoMovieGeometryQuaternion.inverse(law.from.rotation) : null;
  function shift(at: IAutoMovieRigidTransform) {
    const rotation = back ? AutoMovieGeometryQuaternion.multiply(at.rotation, back) : AutoMovieGeometryQuaternion.identity();
    const arm = back ? AutoMovieGeometryQuaternion.rotateVector(rotation, law.from.position) : law.from.position;
    return { at: { position: AutoMovieGeometryVector3.subtract(at.position, arm), rotation }, arm };
  }
  const read: IContactMotion.Read = (second, side) => {
    const placed = placeRelationSide(
      producer, source, law.frame, placing(interval, second, true, side).now, second, side,
    );
    if (!placed.success) return null;
    const { at, velocity } = placed.value;
    if (!velocity) return null;
    const moved = shift(at);
    const angular = back ? AutoMovieGeometryVector3.scale(velocity.angular, 1 / AutoMovieGeometryRotationOperations.RAD2DEG) : { x: 0, y: 0, z: 0 };
    return {
      at: moved.at,
      linear: back ? AutoMovieGeometryVector3.subtract(velocity.linear, AutoMovieGeometryVector3.cross(angular, moved.arm)) : velocity.linear,
      angular,
    };
  };
  if (fixed) {
    const pose: IContactMotion.ReadPose = (second, side) => {
      const placed = placeRelationSide(
        producer, source, law.frame, placing(interval, second, false, side).now, second, side,
      );
      return placed.success ? shift(placed.value.at).at : null;
    };
    Object.defineProperty(read, IContactMotion.displacement, { value: pose });
  }
  return read;
}
