import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";
import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";

/*
 * Whether a body this step is fully dynamic with no authored pose authority:
 * a simulated body whose sampled target withdraws all tracking, selects no
 * kinematic segments, owns every segment natively and hands none back. The
 * tracker then only releases it (`trackPhysicalWorld`), and its motion is the
 * solver's alone, so a settled body of this kind may hold its pose
 * (`settlePhysicalBodies`).
 */
export function physicalBodyWithdrawn(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  bound: Pick<IAutoMovieEnginePhysicalBinding, "ids" | "dynamic" | "handoffs">,
): boolean {
  const at: number = bound.ids.indexOf(body.id);
  return (
    body.mode.kind !== "kinematic" &&
    AutoMovieEnginePhysicalTracking.withdrawn(target) &&
    target.dynamicSegments === undefined &&
    bound.dynamic[at]?.length === body.profile.segments.length &&
    !hasPhysicalHandoff(bound.handoffs[at])
  );
}
