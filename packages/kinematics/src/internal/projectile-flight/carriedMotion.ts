import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { ICarriedMotion } from "./ICarriedMotion";
import type { IFlightBody } from "./IFlightBody";
import type { IRelease } from "./IRelease";
import { incomingFrames } from "./incomingFrames";
import { incomingVelocity } from "./incomingVelocity";

/** Differentiate the displayed grip up to the release, for the prop's centre and its turn. */
export function carriedMotion(
  { row, prop, time, frame }: Pick<IRelease, "row" | "prop" | "time" | "frame">,
  reader: Reader,
  { body, sphere }: Pick<IFlightBody, "body" | "sphere">,
): IAutoMovieResult<ICarriedMotion, IAutoMovieCompilerFinding, null> {
  const incoming = incomingFrames(row, prop, time, reader);
  if (!incoming.success) return incoming;
  const { start, mid, first, middle } = incoming.value;
  const centre = sphere?.centre ?? body?.centerOfMass;
  if (centre === null)
    return motionFailure("motion.flight", "reference", prop, "a measured centre of mass",
      "The body turns about an unknown point after its release.");
  const place = (at: Frame): Vector => centre
    ? Rigid.preparePoint(at)(centre)
    : at.position;
  // For R(t) = exp(r(t)) R(release), r vanishes at the release and the left
  // Jacobian there is the identity, so the derivative of r is the world rate.
  const settled = Q.inverse(frame.rotation);
  const turn = (at: Frame): Vector => Rotation.rotationVectorLog(
    Q.multiply(at.rotation, settled),
  );
  return {
    success: true,
    value: {
      ...(centre && { centre }),
      velocity: incomingVelocity(
        start,
        mid,
        time,
        place(first),
        place(middle),
        place(frame),
      ),
      angular: incomingVelocity(start, mid, time, turn(first), turn(middle), {
        x: 0,
        y: 0,
        z: 0,
      }),
    },
  };
}
