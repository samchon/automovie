import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";
import { length as lengthVector3 } from "../vectors/vector3/length";

/** The disturbance tracker reads nonzero pushes in authored order. */
export function byDisturbedBody(
  input: IAutoMoviePhysicalSimulationInput.IInput,
): Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> {
  const tracked: Set<string> = new Set(
    input.bodies
      .filter(
        (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          body.balance !== undefined && body.mode.kind !== "kinematic",
      )
      .map((body: IAutoMoviePhysicalSimulationInput.IBody): string => body.id),
  );
  const pushes: Map<string, IAutoMoviePhysicalSimulationInput.IInputImpulse[]> =
    new Map();
  for (const push of input.impulses) {
    if (
      !tracked.has(push.body) ||
      !(lengthVector3(push.impulse) > 0)
    )
      continue;
    let body: IAutoMoviePhysicalSimulationInput.IInputImpulse[] | undefined =
      pushes.get(push.body);
    if (body === undefined) pushes.set(push.body, (body = []));
    body.push(push);
  }
  return pushes;
}
