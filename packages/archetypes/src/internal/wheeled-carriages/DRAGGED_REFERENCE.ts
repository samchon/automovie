import type { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";

/**
 * What each dragged load is built of where its author states nothing, metres.
 * No maker's sheet of one was read; every figure is an estimate.
 */
export const DRAGGED_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeDragged.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeDragged.Dimension, number>>>
  >
> = {
  plough: {
    shareLength: 0.35,
    shareDepth: 0.05,
    mouldboardLength: 0.4,
    mouldboardHeight: 0.24,
    beamRise: 0.3,
    beamDiameter: 0.08,
    handleDiameter: 0.04,
    standardWidth: 0.05,
    mouldboardSheet: 0.03,
    mouldboardBehind: 0.05,
    gripLength: 0.12,
  },
  harrow: { barWidth: 0.06, barHeight: 0.06, tineDiameter: 0.024 },
  log: {},
  sledge: { runnerWidth: 0.06, runnerHeight: 0.08, bedThickness: 0.05 },
};
