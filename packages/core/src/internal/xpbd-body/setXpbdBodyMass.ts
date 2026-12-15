import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";

/** Replace the body's mass properties while holding its frame origin. */
export function setXpbdBodyMass(
  body: AutoMovieCoreXpbdBody,
  mass: number,
  centerOfMass: IAutoMovieVector3,
  inertia: IAutoMovieVector3,
  inertiaRotation: IAutoMovieQuaternion,
): void {
  const origin: IAutoMovieVector3 = body.translation();
  body.bodyMass = mass;
  body.centerOfMass = { ...centerOfMass };
  body.inertia = { ...inertia };
  body.inertiaRotation = normalizeQuaternion(inertiaRotation);
  body.place(origin, body.orientation);
  body.previousCenter = { ...body.center };
}
