import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * How a sleeve lies at either end of a bar along `X`: `+Y` out of the bar, and `+X` turned so
 * that a plate which stands upright on its own hangs upright on the bar.
 */
export const SLEEVE_FRAMES = {
  /** Out toward `+X`, `+X` of the frame toward `-Z`. */
  left: [0.5, 0.5, -0.5, 0.5],

  /** Out toward `-X`, `+X` of the frame toward `+Z`. */
  right: [0.5, -0.5, 0.5, 0.5],
} as const satisfies Readonly<Record<"left" | "right", IStandingBodies.Turn>>;
