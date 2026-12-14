import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicsCache,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalJointRelativeRotation } from "../physical-joint-targets/preparePhysicalJointRelativeRotation";
import { inverse } from "../rotation/quaternion/inverse";
import { multiply } from "../rotation/quaternion/multiply";
import { prepareSlerp } from "../rotation/quaternion/prepareSlerp";
import type { IPhysicalTrackingForecast } from "./IPhysicalTrackingForecast";
import type { IPhysicalTrackingSampleBody } from "./IPhysicalTrackingSampleBody";
import type { IPhysicalTrackingSampleJoint } from "./IPhysicalTrackingSampleJoint";
import type { IPhysicalTrackingSampleSegment } from "./IPhysicalTrackingSampleSegment";
import { preparePhysicalTrackingForecasts } from "./preparePhysicalTrackingForecasts";

/**
 * Prepare a run's dense authored-relative joint errors at any cached film
 * second, without retaining film-sized diagnostics. Error is the shortest
 * relative-rotation distance in radians; saturation entries are the most
 * recent completed step's pre-solve demand forecasts.
 */
export function preparePhysicalTrackingSample(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  cache: IAutoMoviePhysicsCache,
  diagnostics: readonly IAutoMoviePhysicalSimulationInput.IDiagnostic[],
): (t: number) => IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
  const bodies: IPhysicalTrackingSampleBody[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
    ): IPhysicalTrackingSampleBody => ({
      id: body.id,
      joints: body.profile.joints.map(
        (
          joint: IAutoMoviePhysicalSimulationInput.IBody["profile"]["joints"][number],
        ): IPhysicalTrackingSampleJoint => ({
          id: joint.id,
          relative: preparePhysicalJointRelativeRotation(joint),
        }),
      ),
      targets: body.targets.map(
        (
          target: IAutoMoviePhysicalSimulationInput.ITarget,
          index: number,
        ): IPhysicalTrackingSampleSegment[] => {
          const next: IAutoMoviePhysicalSimulationInput.ITarget | undefined =
            body.targets[index + 1];
          return body.profile.segments.map(
            ({ bone }: { bone: string }): IPhysicalTrackingSampleSegment => {
              const pose: IAutoMovieRigidTransform = target.segments[bone]!;
              const key: IAutoMovieRigidTransform["rotation"] = prepareSlerp(
                pose.rotation,
                pose.rotation,
              )(0);
              const between: IPhysicalTrackingSampleSegment["between"] =
                next === undefined
                  ? undefined
                  : prepareSlerp(pose.rotation, next.segments[bone]!.rotation);
              return { bone, position: pose.position, key, between };
            },
          );
        },
      ),
    }),
  );
  const rate: number = input.rate;
  const forecasts: (
    t: number,
  ) => IPhysicalTrackingForecast["saturation"] | undefined =
    preparePhysicalTrackingForecasts(bodies, diagnostics);
  return (t: number): IAutoMoviePhysicalSimulationInput.IDiagnostic[] => {
    const frame: IAutoMoviePhysicalFrame = cache.at(t);
    const sample: number = t * rate;
    const before: number = Math.floor(sample);
    const after: number = Math.ceil(sample);
    const u: number = sample - before;
    const forecast: IPhysicalTrackingForecast["saturation"] | undefined =
      forecasts(before / rate);
    const result: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];
    for (const [bodyPlace, body] of bodies.entries()) {
      const goals: Record<string, IAutoMovieRigidTransform> =
        Object.fromEntries(
          body.targets[before]!.map(
            (
              segment: IPhysicalTrackingSampleSegment,
            ): [string, IAutoMovieRigidTransform] => [
              segment.bone,
              {
                position: segment.position,
                rotation: before === after ? segment.key : segment.between!(u),
              },
            ],
          ),
        );
      for (const [jointPlace, joint] of body.joints.entries()) {
        const delta: IAutoMovieRigidTransform["rotation"] = multiply(
          joint.relative(goals),
          inverse(joint.relative(frame.bodies[body.id]!)),
        );
        const error: number =
          2 *
          Math.atan2(Math.hypot(delta.x, delta.y, delta.z), Math.abs(delta.w));
        const saturated: IAutoMoviePhysicalSimulationInput.IDiagnostic["saturated"] =
          forecast?.[bodyPlace]?.[jointPlace] ?? [];
        result.push({
          time: t,
          body: body.id,
          joint: joint.id,
          error,
          saturated: [...saturated],
        });
      }
    }
    return result;
  };
}
