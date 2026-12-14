import type { IAutoMovieAuditPhysicalOutcomes } from "@automovie/interface";

import { prepareSamplePhysicalContactEvents } from "../physical-contact-recording/prepareSamplePhysicalContactEvents";

/**
 * Refuse invalid event windows, observed times and receipt authority before
 * evaluating outcome promises.
 */
export function admitPhysicalOutcomes(
  input: IAutoMovieAuditPhysicalOutcomes.IInput,
): void {
  function name(value: string): boolean {
    return !!value.trim();
  }
  function time(t: number, tolerance: number): boolean {
    return t >= 0 && tolerance >= 0;
  }
  for (const action of input.actions)
    if (
      !name(action.id) ||
      !time(action.time, action.tolerance) ||
      !name(action.actor) ||
      !name(action.target) ||
      !action.actorShapes.length ||
      !action.actorShapes.every(name) ||
      !action.targetShapes.length ||
      !action.targetShapes.every(name)
    )
      throw new Error("Invalid physical outcome promise");
  for (const fall of input.falls)
    if (
      !name(fall.id) ||
      !name(fall.body) ||
      !time(fall.time, fall.tolerance)
    )
      throw new Error("Invalid physical fall promise");
  for (const [body, time] of Object.entries(input.observedFalls))
    if (!name(body) || time < 0)
      throw new Error("Invalid observed physical fall time");
  for (const receipt of input.contacts)
    prepareSamplePhysicalContactEvents(receipt)(0);
}
