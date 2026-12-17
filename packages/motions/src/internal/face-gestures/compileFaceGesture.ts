import { handToFace } from "../held-prop/handToFace";
import type { PlaceMotion } from "../motion-compiler/composition/PlaceMotion";
import { compileMotionSummary } from "../motion-compiler/composition/compileMotionSummary";
import { compilePlacedMotion } from "../motion-compiler/composition/compilePlacedMotion";

/**
 * Publish a planned hand-to-face gesture on its placed, eventless summary.
 * Each occurrence binds its family and the projection of its placed task.
 * Only a complete gesture interrupts and names its arrival.
 */
export const compileFaceGesture: PlaceMotion<"family" | "decisive" | "yields"> =
  compilePlacedMotion(
    { type: "summary" },
    compileMotionSummary("base", {
      interrupts: handToFace.interrupts,
      overlay: handToFace.overlay,
    }),
  );
