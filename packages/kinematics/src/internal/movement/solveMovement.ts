import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementFluid,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { AutoMoviePhysicsFluid as Fluid } from "@automovie/physics";

import { bindAttachment } from "./bindAttachment";
import { bindCloth } from "./bindCloth";
import { bindGroup } from "./bindGroup";
import { bindImprint } from "./bindImprint";
import { bindLeggedAction } from "./bindLeggedAction";
import { bindLine } from "./bindLine";
import { bindMovement } from "./bindMovement";
import { bindPlacedMovement } from "./bindPlacedMovement";
import { bindRecurring } from "./bindRecurring";
import { bindRigid } from "./bindRigid";
import { bindTrain } from "./bindTrain";
import { bindWaterSurface } from "./bindWaterSurface";
import { movementFinding } from "./movementFinding";

export function solveMovement(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovement>,
  readPerformance?: () => IAutoMoviePerformanceReader | undefined,
): IAutoMovieMotionMovementOutput {
  if (movement.type === "drawn" || movement.type === "mate")
    return bindAttachment(request, occurrence, movement, readPerformance);
  if (movement.type === "rigid") return bindRigid(request, occurrence, movement, readPerformance);
  if (movement.type === "clothFollow" || movement.type === "clothClosure" || movement.type === "clothDressing")
    return bindCloth(request, occurrence, movement, readPerformance?.());
  if (movement.type === "line" || movement.type === "hitch")
    return bindLine(request, occurrence, movement, readPerformance?.());
  if (movement.type === "recurring")
    return bindRecurring(request, occurrence, movement);
  if (movement.type === "surface")
    return movement.displacement.type === "imprint"
      ? bindImprint(request, occurrence, movement.displacement, readPerformance)
      : bindWaterSurface(occurrence, movement.displacement);
  if (movement.type === "fluid") {
    const { start } = movement;
    if (!Number.isFinite(start))
      return { type: "movement", occurrence, value: { success: false, value: null,
        errors: [movementFinding(occurrence, "start", start, "A spray needs a finite start time.")] } };
    const domain = structuredClone(movement.domain) as IAutoMovieMotionMovementFluid["domain"];
    const admitted = Fluid.validate({ domain });
    if (!admitted.success)
      return { type: "movement", occurrence, value: { success: false, value: null,
        errors: admitted.errors.map((error) => ({
          ...error, segments: [...occurrence.path, "domain", error.path],
          sources: [], iterations: occurrence.iterations,
        })) } };
    const spray = Fluid.prepareSpray(domain);
    return { type: "movement", occurrence, value: { success: true,
      value: { bodies: [], spray: (time) => spray(time - start) } } };
  }
  if (movement.type === "group")
    return movement.spacing.type === "coupled"
      ? bindTrain(request, occurrence, movement.spacing)
      : bindGroup(request, occurrence, movement);
  if (movement.type === "leggedAct" || movement.type === "leggedPose" || movement.type === "leggedSpans")
    return bindLeggedAction(request, occurrence, movement);
  if (movement.type === "occurrence")
    return bindPlacedMovement(occurrence, movement, readPerformance?.());
  const result = bindMovement(request, occurrence, movement);
  return { type: "movement", occurrence, value: result.success
    ? { success: true, value: { bodies: [result.value] } } : result };
}
