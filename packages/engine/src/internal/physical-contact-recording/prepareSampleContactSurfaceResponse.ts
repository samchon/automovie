import type {
  IAutoMovieSampleContactSurfaceResponse,
} from "@automovie/interface";

import type {
  ISampleContactSurfaceResponseContact,
} from "./ISampleContactSurfaceResponseContact";
import {
  prepareSamplePhysicalContactEvents,
} from "./prepareSamplePhysicalContactEvents";
import { length } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

export function prepareSampleContactSurfaceResponse(
  fixed: Omit<
    IAutoMovieSampleContactSurfaceResponse.IInput,
    "time" | "point" | "center"
  >,
): (
  input: Pick<
    IAutoMovieSampleContactSurfaceResponse.IInput,
    "time" | "point" | "center"
  >,
) => number {
  const { radius, weightPerImpulse, decayDuration: decaySeconds } = fixed;
  const refused: boolean =
    radius <= 0 || weightPerImpulse < 0 || decaySeconds <= 0;
  const contacts: readonly ISampleContactSurfaceResponseContact[] =
    fixed.contacts.map((receipt): ISampleContactSurfaceResponseContact => ({
      receipt,
      events:
        prepareSamplePhysicalContactEvents(receipt),
      geometric: fixed.geometricImpulses[receipt.id],
    }));
  return (
    input: Pick<
      IAutoMovieSampleContactSurfaceResponse.IInput,
      "time" | "point" | "center"
    >,
  ): number => {
    const t: number = input.time;
  /*
   * Local accumulating appearance weight at an actual provider surface point.
   * Provider-owned colour/roughness channels consume this scalar. Each contact
   * centre is supplied in the same current provider frame as the sample, so skin
   * marks follow the struck region through later articulation. Engine does not
   * choose a whole-part tint or assert a medical bruise model.
   */
    if (t < 0 || refused)
    throw new Error("Invalid contact surface response time, radius or weights");
    let weight: number = 0;
    for (const { receipt, events, geometric } of contacts) {
      for (const event of events(t)) {
        const impulse: number | undefined =
        event.source === "solver" ? event.impulse! : geometric;
        if (impulse === undefined || impulse < 0)
        throw new Error(
          `Surface response requires an impulse for ${receipt.id}`,
        );
        const distance: number = length(
          subtract(input.point, input.center(event)),
        );
        if (distance >= radius) continue;
        const relative: number = distance / radius;
        const localized: number = (1 - relative * relative) ** 2;
        weight +=
        impulse *
        weightPerImpulse *
        localized *
        Math.exp(-(t - event.start) / decaySeconds);
      }
    }
    return Math.min(1, weight);
  };
}
