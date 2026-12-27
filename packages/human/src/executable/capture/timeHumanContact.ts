import type { IAutoMovieHumanSkinInstance } from "@automovie/interface";

import type { IHumanContactInspection } from "../../internal/self-contact/IHumanContactInspection";
import type { IHumanSelfContact } from "../../internal/self-contact/IHumanSelfContact";

/**
 * Time one contact inspection without charging the pose snapshot to either step.
 *
 * @param contact Prepared surface of the figure in the capture.
 * @param instance Posed skin with the same preparation.
 * @param now Monotonic capture clock in milliseconds.
 * @returns The inspection and its separate readback and measurement costs.
 */
export function timeHumanContact(
  contact: IHumanSelfContact,
  instance: IAutoMovieHumanSkinInstance,
  now: () => number = (): number => performance.now(),
): IHumanContactInspection & { placement: number; milliseconds: number } {
  const times: Partial<Record<"placing" | "placed" | "measuring" | "measured", number>> = {};
  const inspection = contact.inspect(instance, (phase): void => {
    times[phase] = now();
  });
  if (inspection.kind === "unknown")
    throw new Error("The contact pose belongs to a different preparation.");
  const { placing, placed, measuring, measured } = times;
  if (placing === undefined || placed === undefined ||
      measuring === undefined || measured === undefined)
    throw new Error("Incomplete self-contact timing.");
  return {
    ...inspection,
    placement: placed - placing,
    milliseconds: measured - measuring,
  };
}
