import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import { hasPhysicalHandoff } from "../physical-simulation/hasPhysicalHandoff";
import { physicalTrackingWithdrawn } from "../physical-tracking/physicalTrackingWithdrawn";

/**
 * Prepare whether a body is fully dynamic at a step with no authored pose authority:
 * a simulated body whose sampled target withdraws all tracking, selects no
 * kinematic segments, owns every segment natively and hands none back. The
 * tracker then only releases it (`prepareTrackPhysicalWorld`), and its motion is
 * the solver's alone, so a settled body of this kind may hold its pose
 * (`settlePhysicalBodies`).
 * @param at The body's position in the input.
 * @returns The reader of its sampled target.
 */
export function preparePhysicalBodyWithdrawn(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  at: number,
  bound: Pick<IAutoMovieCorePhysicalBinding, "dynamic" | "handoffs">,
): (target: IAutoMoviePhysicalSimulationInput.ITarget) => boolean {
  if (body.mode.kind === "kinematic") return (): boolean => false;
  const segments: number = body.profile.segments.length;
  return (target: IAutoMoviePhysicalSimulationInput.ITarget): boolean =>
    physicalTrackingWithdrawn(target) &&
    target.dynamicSegments === undefined &&
    bound.dynamic[at]?.length === segments &&
    !hasPhysicalHandoff(bound.handoffs[at]);
}
