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
  const initial = law.frame;
  const fixed = initial.type === "fixed" && !("placingAt" in law) && !("placingAt" in given);
  const body = fixed ? initial.body : -1;
  const link = fixed ? initial.link : -1;
  const { staging, pieces } = source.placingAt ? source : law;
  const byBody = source.placingAt ? undefined : source.lookup?.().byBody;
  // Only the fixed frame reads this sweep. Holders still need their own links.
  const links =
    Number.isInteger(body) && body >= 0 && body < staging.bodies.length &&
    Number.isInteger(link) && link >= 0 && link <= 0x7fffffff &&
    staging.bodies[body]?.rig.links[link] !== undefined
      ? new Map([[body, Int32Array.of(link)]])
      : undefined;
  const placing = source.placingAt ?? preparePhasePlacing(
    producer, staging, pieces, !fixed, links, undefined, undefined, byBody,
  );
  let full: ReturnType<typeof preparePhasePlacing> | undefined;
  function placement(frame: IContactMotion.ITransport["frame"]) {
    // A changed target must never see a partial sweep cached for the original link.
    if (!links || (
      frame === initial && frame.type === "fixed" && frame.body === body && frame.link === link
    ))
      return placing;
    full ??= preparePhasePlacing(
      producer, staging, pieces, !fixed, undefined, undefined, undefined, byBody,
    );
    return full;
  }
  const back = law.turns ? AutoMovieGeometryQuaternion.inverse(law.from.rotation) : null;
  function shift(at: IAutoMovieRigidTransform) {
    const rotation = back ? AutoMovieGeometryQuaternion.multiply(at.rotation, back) : AutoMovieGeometryQuaternion.identity();
    const arm = back ? AutoMovieGeometryQuaternion.rotateVector(rotation, law.from.position) : law.from.position;
    return { at: { position: AutoMovieGeometryVector3.subtract(at.position, arm), rotation }, arm };
  }
  const read: IContactMotion.Read = (second, side) => {
    const frame = law.frame;
    const placed = placeRelationSide(
      producer, source, frame, placement(frame)(interval, second, true, side).now, second, side,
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
      const frame = law.frame;
      const placed = placeRelationSide(
        producer, source, frame, placement(frame)(interval, second, false, side).now, second, side,
      );
      return placed.success ? shift(placed.value.at).at : null;
    };
    Object.defineProperty(read, IContactMotion.displacement, { value: pose });
  }
  return read;
}
