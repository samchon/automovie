import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieEnginePhysicalTracking,
} from "../../physics/AutoMovieEnginePhysicalTracking";
import type {
  AutoMovieEnginePhysicsTrackingTypes,
} from "../../physics/AutoMovieEnginePhysicsTrackingTypes";
import { add } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { preparePhysicalTrackingForce } from "../physical-tracking/preparePhysicalTrackingForce";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function preparePhysicalRootExternal(
  fixed: Pick<
    AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
    "body" | "settings" | "dt"
  >,
): (
  input: Omit<
    AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
    "body" | "settings" | "dt"
  >,
) => AutoMovieEnginePhysicsTrackingTypes.IRootExternalResult {
  const { body, settings, dt } = fixed;
  const { mass } = body.profile;
  const weight: number =
    body.mode.kind === "exaggerated" ? body.mode.gravity : 1;
  const forceAt: ReturnType<
    typeof AutoMovieEnginePhysicalTracking.prepareForce
  > = preparePhysicalTrackingForce(dt);
  return (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootExternalInput,
      "body" | "settings" | "dt"
    >,
  ): AutoMovieEnginePhysicsTrackingTypes.IRootExternalResult => {
  /*
   * The root's demand under an external wrench: the servo toward the root's goal
   * (`AutoMovieEnginePhysicalTracking.force`), with the body's weight compensated and
   * the total held within the strength's share of the maximum root force; and the
   * trunk servo's moment with the gravity compensation moment, each axis held
   * within the strength's share of the maximum root torque.
   * @param input The simulation's settings, the simulated body, its root body,
   * the root's goal and intent, the tracking strength, the trunk servo's
   * moment, the gravity compensation moment about the root and the integration
   * duration, seconds.
   * @returns The force, world newtons, and moment, world N m, to apply.
   */
    const { base, strength } = input;
    const position: IAutoMovieVector3 = base.translation();
    let force: IAutoMovieVector3 = forceAt(
      subtract(input.rootGoal, position),
      subtract(
        base.velocityAtPoint(position),
        input.rootIntent.velocity,
      ),
      mass,
      body.rootStiffness * strength,
      body.rootDamping * strength,
      body.maximumRootForce * strength,
    );
    if (body.compensateGravity) {
      force = subtract(
      force,
      scale(
        settings.gravity,
        mass * strength * weight,
      ),
    );
      const magnitude: number = length(force);
      if (magnitude > body.maximumRootForce * strength)
      force = scale(
        force,
        (body.maximumRootForce * strength) / magnitude,
      );
    }
    if (!body.rootTorque || strength <= 0)
    return { force, torque: { x: 0, y: 0, z: 0 } };
    const torque: IAutoMovieVector3 = add(
      input.orientation,
      scale(input.gravity, strength),
    );
    const limit: number = body.rootTorque.maximumTorque * strength;
    return {
      force,
      torque: {
        x: Math.max(-limit, Math.min(limit, torque.x)),
        y: Math.max(-limit, Math.min(limit, torque.y)),
        z: Math.max(-limit, Math.min(limit, torque.z)),
      },
    };
  };
}
