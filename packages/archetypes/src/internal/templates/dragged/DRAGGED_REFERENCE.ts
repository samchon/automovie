import type { DraggedDimension } from "./DraggedDimension";
import type { DraggedKind } from "./DraggedKind";

export const DRAGGED_REFERENCE: Readonly<Record<DraggedKind, Readonly<Partial<Record<DraggedDimension, number>>>>> = {
  plough: {
    length: 1.8, width: 0.3, height: 0.45, handleHeight: 0.9, handleSpread: 0.6, mass: 45,
    shareLength: 0.35, shareDepth: 0.05, mouldboardLength: 0.4, mouldboardHeight: 0.24,
    beamRise: 0.3, beamDiameter: 0.08, handleDiameter: 0.04, standardWidth: 0.05,
    mouldboardSheet: 0.03, mouldboardBehind: 0.05, gripLength: 0.12,
  },
  harrow: {
    length: 1.6, width: 1.2, height: 0.18, mass: 95,
    barWidth: 0.06, barHeight: 0.06, tineDiameter: 0.024,
  },
  log: { length: 3, width: 0.35, mass: 200 },
  sledge: {
    length: 1.8, width: 0.9, height: 0.3, bedLength: 1.5, mass: 40,
    runnerWidth: 0.06, runnerHeight: 0.08, bedThickness: 0.05,
  },
};
