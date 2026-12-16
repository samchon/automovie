import { compilePlacedMotion } from "../motion-compiler/composition/compilePlacedMotion";
import type { PlaceMotion } from "../motion-compiler/composition/PlaceMotion";
import { prepareFaceSummary } from "./prepareFaceSummary";

/**
 * Publish a planned hand-to-face gesture on its placed, eventless summary.
 * Only a complete gesture interrupts and names its arrival.
 */
export const compileFaceGesture: PlaceMotion<"family" | "decisive" | "yields"> =
  compilePlacedMotion({ type: "summary" }, prepareFaceSummary);
