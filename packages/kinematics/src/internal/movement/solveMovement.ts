import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRequest,
  IAutoMovieConstraintError,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementFluid,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import { AutoMoviePhysicsFluid as Fluid } from "@automovie/physics";

import { readMotionTrajectoryLegErrors } from "../motion-path/timing/readMotionTrajectoryLegErrors";
import { retainedPropsOf } from "../performance/retainedProps";
import { bindAttachment } from "./bindAttachment";
import { bindCloth } from "./bindCloth";
import { bindGroup } from "./bindGroup";
import { bindImprint } from "./bindImprint";
import { bindLeggedAction } from "./bindLeggedAction";
import { bindLine } from "./bindLine";
import { bindLoads } from "./bindLoads";
import { bindMovement } from "./bindMovement";
import { bindPlacedMovement } from "./bindPlacedMovement";
import { bindRecurring } from "./bindRecurring";
import { bindRigid } from "./bindRigid";
import { bindSway } from "./bindSway";
import { bindTow } from "./bindTow";
import { bindTrain } from "./bindTrain";
import { bindWaterSurface } from "./bindWaterSurface";
import { bindWave } from "./bindWave";
import { movementFinding } from "./movementFinding";

export function solveMovement(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  movement: Context.IData<IAutoMovieMotionMovement>,
  readPerformance?: (
    demand?: IAutoMoviePerformanceReader.IRequest,
  ) => IAutoMoviePerformanceReader | undefined,
): IAutoMovieMotionMovementOutput {
  if (movement.type === "vehicle" && movement.guide.type === "leader") {
    const { leader, site, start, end, surface } = movement.guide;
    const source = solveMovement(
      request,
      { ...occurrence, path: [...occurrence.path, "guide", "leader"] },
      leader,
      readPerformance,
    );
    if (!source.value.success) return { ...source, occurrence };
    const moved = source.value.value;
    const body = moved.bodies.at(-1);
    if (!body) return { type: "movement", occurrence, value: { success: false, value: null,
      errors: [movementFinding(occurrence, "guide.leader", leader.type, "The tow needs a moving body.")] } };
    const ground = surface ?? (leader.type === "legged" ? leader.ground :
      leader.type === "vehicle" ? leader.guide.surface : undefined);
    const result = bindTow(
      request,
      occurrence,
      body,
      ground?.type === "plane" ? ground.height : undefined,
      { model: movement.model, travels: movement.travels, site, start, end },
    );
    return {
      type: "movement",
      occurrence,
      value: result.success
        ? {
            success: true,
            value: { ...moved, bodies: [...moved.bodies, result.value] },
          }
        : { ...result, value: moved },
    };
  }
  if (movement.type === "drawn" || movement.type === "mate")
    return bindAttachment(request, occurrence, movement, readPerformance);
  if (movement.type === "rigid")
    return bindRigid(request, occurrence, movement, readPerformance);
  if (movement.type === "clothClosure")
    return bindCloth(request, occurrence, movement, readPerformance?.({
      frames: ["gripLeft", "gripRight"].map((name) => ({
        type: "site", performer: movement.performer, path: [name],
      })),
    }), readPerformance);
  if (movement.type === "clothDressing") {
    const seat = movement.supports.find(
      (support) => support.owner === "wearer",
    )?.anchor;
    let wearer = seat && "entity" in seat ? seat.entity : undefined;
    if (!wearer) {
      const reader = readPerformance?.();
      const soft = reader &&
        retainedPropsOf(reader)?.declarations.find((
        prop,
      ) => prop.id === movement.item)?.soft;
      if (soft?.type === "clothFollow") wearer = soft.wearer;
    }
    return bindCloth(
      request,
      occurrence,
      movement,
      wearer
        ? readPerformance?.({
            keypoints: [wearer],
            measures: [
              {
                subject: wearer,
                names: [
                  movement.garment === "shirt" ? "handBreadth" : "footBreadth",
                ],
              },
            ],
          })
        : undefined,
      readPerformance,
    );
  }
  if (movement.type === "clothFollow")
    return bindCloth(request, occurrence, movement,
      readPerformance?.(movement.cloth.type === "layer" ? { shapes: [movement.wearer] } : undefined));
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
    const domain = structuredClone(
      movement.domain,
    ) as IAutoMovieMotionMovementFluid["domain"];
    const admitted = Fluid.validate({ domain });
    if (!admitted.success)
      return { type: "movement", occurrence, value: { success: false, value: null,
        errors: admitted.errors.map((error) => ({
          ...error, segments: [...occurrence.path, "domain", error.path],
          sources: [], iterations: occurrence.iterations,
        })) } };
    const spray = Fluid.prepareSpray(domain);
    return {
      type: "movement",
      occurrence,
      value: {
        success: true,
        value: { bodies: [], spray: (time) => spray(time - start) },
      },
    };
  }
  if (movement.type === "group")
    return movement.spacing.type === "coupled"
      ? bindTrain(request, occurrence, movement.spacing)
      : bindGroup(request, occurrence, movement, readPerformance);
  if (
    movement.type === "leggedAct" ||
    movement.type === "leggedPose" ||
    movement.type === "leggedSpans"
  )
    return bindLeggedAction(request, occurrence, movement, readPerformance);
  if (movement.type === "occurrence")
    return bindPlacedMovement(occurrence, movement, readPerformance?.());
  if (
    movement.type === "entity" &&
    movement.travels?.some((travel) => travel.type === "sway")
  )
    return bindSway(request, occurrence, movement);
  if (movement.type === "entity" && movement.travels?.some((travel) =>
    travel.type === "wave" || travel.type === "chainWave"))
    return bindWave(request, occurrence, movement);
  const carrier = movement.type === "entity" && movement.loads?.length
    ? { ...movement, loads: undefined }
    : movement;
  let problems: IAutoMovieConstraintError[] | undefined;
  const result = bindMovement(request, occurrence, carrier, {
    readPerformance,
    reportFlight: carrier.type === "entity" && carrier.course?.type === "flight"
      ? (issue) => {
          problems = [issue];
        }
      : undefined,
  });
  // A failed route has no value to sample. Diagnose the original declaration
  // only on failure so a valid ride never pays for a second validation pass.
  if (!result.success && carrier.type === "vehicle" && carrier.guide.type === "trajectory" &&
      carrier.guide.trajectory.kind !== "timed" && result.errors.some((issue) => issue.axis === "movement"))
    problems = readMotionTrajectoryLegErrors(carrier.guide.trajectory);
  if (problems?.length) return { type: "movement", occurrence, value: {
    success: false, value: result.success ? { bodies: [result.value] } : null,
    errors: problems.map((issue) => ({ ...issue, sources: [], iterations: occurrence.iterations,
      segments: [...occurrence.path, ...issue.path.replace(/^\$input\./, "").replace(/\[(\d+)\]/g, ".$1").split(".")] })),
  } };
  if (!result.success) return { type: "movement", occurrence, value: {
    ...result,
    errors: result.errors.map((error) => error.source?.domain === "constraint" && error.source.kind === "temporal"
      ? { ...error.source, segments: error.segments, sources: error.sources, iterations: error.iterations }
      : error),
  } };
  if (movement.type === "entity" && movement.loads?.length)
    return bindLoads(request, occurrence, movement.loads, result.value);
  return {
    type: "movement",
    occurrence,
    value: { success: true, value: { bodies: [result.value] } },
  };
}
