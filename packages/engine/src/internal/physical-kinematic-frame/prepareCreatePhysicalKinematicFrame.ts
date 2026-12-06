import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  preparePhysicalTargetVelocity,
} from "../physical-contact-targets/preparePhysicalTargetVelocity";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareCreatePhysicalKinematicFrame(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): (step: number) => IAutoMoviePhysicalFrame {
  const velocityBetween = preparePhysicalTargetVelocity(
    input.rate,
  );
  return (step: number): IAutoMoviePhysicalFrame => {
  /*
   * Authored state remains first-class and uses finite differences only for
   * reported velocities.
   */
    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
    for (const body of input.bodies) {
      const segments: IAutoMoviePhysicalFrame["bodies"][string] =
      Object.create(null);
      bodies[body.id] = segments;
      const targets = body.targets[step]!.segments;
      const previous = body.targets[Math.max(0, step - 1)]!.segments;
      for (const segment of body.profile.segments) {
        const pose: IAutoMovieRigidTransform = targets[segment.bone]!;
        const before: IAutoMovieRigidTransform = previous[segment.bone]!;
        segments[segment.bone] = {
        ...structuredClone(pose),
        ...(step === 0
          ? {
              velocity: scale(
                subtract(pose.position, before.position),
                0,
              ),
              angularVelocity: { x: 0, y: 0, z: 0 },
            }
          : velocityBetween(before, pose)),
      };
      }
    }
    return { time: step / input.rate, bodies };
  };
}
