import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Report the authored string geometry that prevents a contact. */
export function refuseInstrumentStringContact(
  site: string,
  reason: string,
  string: string,
): never {
  throw createHumanMotionAbort({
    kind: "affordance",
    axis: "instrument.prop",
    value: site,
    reason: `${string}: ${reason}`,
    fix: "supply the instrument's rigid string, fret and soundboard contacts",
  });
}
