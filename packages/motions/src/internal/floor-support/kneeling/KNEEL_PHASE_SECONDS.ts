/**
 * Seconds of each phase for the reference hip height
 * (`walkRoot.REFERENCE_HIP`), scaled to a body by the square root of its own
 * hip height (dynamic similarity); the phases themselves have no located
 * measurement.
 */
export const KNEEL_PHASE_SECONDS: Readonly<Record<PHASESEntryItem, number>> = {
  step: 0.7,
  lower: 1.0,
  second: 0.9,
  sit: 0.8,
};

/**
 * The alternatives of `PHASESEntryItem`'s site.
 */
type PHASESEntryItem = "step" | "lower" | "second" | "sit";
