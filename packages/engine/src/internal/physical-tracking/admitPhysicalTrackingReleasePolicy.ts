import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

import { physicalTrackingShapesSelected } from "./physicalTrackingShapesSelected";

/**
 * Admit a body's contact withdrawal: it names actual other-body geometry and
 * a local-time window.
 */
export function admitPhysicalTrackingReleasePolicy(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): void {
  if (body.releaseOnContact === undefined) return;
  const policy: NonNullable<
    IAutoMoviePhysicalSimulationInput.IBody["releaseOnContact"]
  > = body.releaseOnContact;
  const other: IAutoMoviePhysicalSimulationInput.IBody | undefined =
    input.bodies.find(
      (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
        candidate.id === policy.otherBody,
    );
  if (
    body.mode.kind === "kinematic" ||
    policy.start < 0 ||
    policy.end < policy.start ||
    policy.end > input.duration ||
    !other ||
    other === body ||
    !physicalTrackingShapesSelected(body.profile, policy.shapes) ||
    !physicalTrackingShapesSelected(other.profile, policy.otherShapes)
  )
    throw new Error(`${body.id}: invalid contact-triggered release policy`);
}
