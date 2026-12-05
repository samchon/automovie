import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Replace the body's mass properties while holding its frame origin. */
export function setXpbdBodyMass(
  body: AutoMovieEngineXpbdBody,
  mass: number,
  centerOfMass: IAutoMovieVector3,
  inertia: IAutoMovieVector3,
  inertiaRotation: IAutoMovieQuaternion,
): void {
  const origin: IAutoMovieVector3 = body.translation();
  body.bodyMass = mass;
  body.centerOfMass = { ...centerOfMass };
  body.inertia = { ...inertia };
  body.inertiaRotation = AutoMovieEngineQuaternion.normalize(inertiaRotation);
  body.place(origin, body.orientation);
  body.previousCenter = { ...body.center };
}
