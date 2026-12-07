import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import { preparePhysicalBodyWithdrawn } from "./preparePhysicalBodyWithdrawn";
import type { IPhysicalSettlingContext } from "./IPhysicalSettlingContext";
import { preparePhysicalSpanPosePlay } from "../physical-span/preparePhysicalSpanPosePlay";
import { prepareSamplePhysicalContactRelease } from "../physical-contact-release/prepareSamplePhysicalContactRelease";

/**
 * Prepare whether the tracker leaves the body to the solver alone at a step, as
 * `prepareTrackPhysicalWorld` decides it: no prepared span plays it and its
 * sampled target is fully withdrawn (`preparePhysicalBodyWithdrawn`).
 */
export function preparePhysicalSettlingPassive(
  context: IPhysicalSettlingContext,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  at: number,
): (step: number, t: number) => boolean {
  if (body.mode.kind === "kinematic") return (): boolean => false;
  const withdrawn: (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
  ) => boolean = preparePhysicalBodyWithdrawn(body, at, context.bound);
  const sampleTarget: ReturnType<typeof AutoMovieEnginePhysicalTracking.prepareSampleTarget> =
    context.prepareReleaseSampler?.(body.id) ??
    prepareSamplePhysicalContactRelease(body);
  const play = preparePhysicalSpanPosePlay(
    context.bound,
    body,
  );
  return (step: number, t: number): boolean => {
    if (play(context.recovery[body.id], t) !== undefined) return false;
    const before: boolean = context.bound.contactReleased[at] === true;
    const { target, released } = sampleTarget(
      body.targets[step]!,
      context.contacts,
      t,
      before,
    );
    if (released && !before) {
      context.bound.contactReleased[at] = true;
      context.bound.contactReleaseOrder.push(at);
    }
    return withdrawn(target);
  };
}
