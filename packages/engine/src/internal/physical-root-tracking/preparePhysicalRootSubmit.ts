import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieDistributePhysicalSupportWrench,
  IAutoMovieFootfallPattern,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalRootTracking } from "../../physics/AutoMovieEnginePhysicalRootTracking";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { distributePhysicalSupportWrench } from "../physical-support-wrench/distributePhysicalSupportWrench";
import { preparePhysicalRootTransitions } from "../physical-target-tracking/preparePhysicalRootTransitions";
import type { PhysicalRootSupportWrench } from "./PhysicalRootSupportWrench";

/** Prepare a body's momentum task for the motors' whole-body solve, with its support-wrench diagnostic. */
export function preparePhysicalRootSubmit(
  prepared: AutoMovieEnginePhysicalRootTracking.IPrepareInput,
  limbs: readonly IAutoMovieFootfallPattern.ILimb[],
  segments: readonly AutoMovieEngineXpbdBody[],
): (
  input: AutoMovieEnginePhysicalRootTracking.IInput,
  stance: readonly number[],
  wrench: AutoMovieEngineXpbdWorld.IRootTask,
) => PhysicalRootSupportWrench | undefined {
  const { settings, body } = prepared;
  const transitions = preparePhysicalRootTransitions({
    pattern: limbs,
    profile: body.profile,
    segments,
  });
  return (
    input: AutoMovieEnginePhysicalRootTracking.IInput,
    places: readonly number[],
    wrench: AutoMovieEngineXpbdWorld.IRootTask,
  ): PhysicalRootSupportWrench | undefined => {
    const { step, t } = input;
    const stance: readonly IAutoMovieFootfallPattern.ILimb[] = places.map(
      (place: number): IAutoMovieFootfallPattern.ILimb => limbs[place]!,
    );
    const task: AutoMovieEngineXpbdWorld.IRootTask = {
    ...wrench,
    ...transitions({
      stance,
      requested: input.requested ?? [],
      lifted: input.recoveryBones ?? [],
      ...(input.seating ? { seating: input.seating } : {}),
      force: Math.max(0, wrench.force.y),
    }),
  };
    const points: (IAutoMovieCollectPhysicalSupports.IPoint & {
      bone: string;
    })[] = input.supports
    .filter((support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
      stance.some(
        (limb: IAutoMovieFootfallPattern.ILimb): boolean =>
          limb.bone === support.bone,
      ),
    )
    .flatMap(
      (
        support: IAutoMovieCollectPhysicalSupports.ISupport,
      ): (IAutoMovieCollectPhysicalSupports.IPoint & { bone: string })[] =>
        support.samples.map(
          (
            sample: IAutoMovieCollectPhysicalSupports.IPoint,
          ): IAutoMovieCollectPhysicalSupports.IPoint & { bone: string } => ({
            bone: support.bone,
            ...sample,
          }),
        ),
    );
    if (points.length > 0) prepared.base.rootTask = task;
    if (
    Math.round(t * settings.rate * settings.substeps!) %
      settings.substeps! !==
    0
  )
    return undefined;
    const allocated: IAutoMovieDistributePhysicalSupportWrench.IResult =
    distributePhysicalSupportWrench({
      origin: task.origin,
      force: task.force,
      torque: task.torque,
      maximumForce: body.maximumRootForce * input.target.strength,
      points,
    });
    return {
      body: body.id,
      time: step / settings.rate,
      origin: task.origin,
      requested: { force: task.force, torque: task.torque },
      allocated: { force: allocated.force, torque: allocated.torque },
      residual: allocated.residual,
      pointCount: allocated.forces.length,
    };
  };
}
