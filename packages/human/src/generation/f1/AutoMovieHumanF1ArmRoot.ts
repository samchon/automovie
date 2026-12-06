import {
  AutoMovieEngineConstructionPortField,
  AutoMovieEngineEnvelope,
} from "@automovie/engine";

import type { AutoMovieHumanRootMerge } from "../AutoMovieHumanRootMerge";

const TURN = 2 * Math.PI;
const CHORD_SAMPLES = 32;
const commonWidth = AutoMovieEngineConstructionPortField.periodic([
  18, 8, 6, 8, 14, 20, 24, 22,
]);
const smooth = AutoMovieEngineEnvelope.prepareSmoother();
function window(
  phase: number,
  centre: number,
  reach: number,
  falloff: number,
): number {
  const distance = Math.abs(phase - centre);
  return smooth((reach - Math.min(distance, TURN - distance)) / falloff);
}
const widths = Array.from({ length: CHORD_SAMPLES }, (_, k) => {
  const phase = (TURN * k) / CHORD_SAMPLES;
  const fold = window(phase, TURN - 0.21, 0.44, 0.34);
  const returnToArm = window(phase, 0.22, 0.62, 0.43);
  const [width] = commonWidth.at(phase);
  return {
    arm: width * (1 - 0.18 * fold) * (1 - 0.19 * returnToArm),
    trunk: width * (1 + 0.36 * fold),
  };
});

/**
 * The end of f1's arm inside the trunk and its blend
 * (`AutoMovieHumanRootMerge`): carried back 8 mm from its first section, flush
 * with it behind and above and diving in front and under, and closed 24 mm
 * deeper. The blend reaches are in millimetres at 32 equally spaced phases of
 * the arm, starting at the front. In the anterior axillary fold, the reference
 * sections turn gradually across the trunk and more tightly onto the arm. The
 * wider trunk chords spread the turn into the chest wall. Shorter chords on
 * the return keep the blend from rising away from the upper arm. The floor
 * follows the lofted trunk and arm across their rails.
 */
export const AutoMovieHumanF1ArmRoot: {
  readonly root: AutoMovieHumanRootMerge.IRoot;
  readonly chords: readonly number[];
  readonly hostChords: readonly number[];
  readonly foldFill: {
    readonly stationShare: number;
    readonly phase: number;
    readonly radiusMm: number;
  };
  readonly columns: number;
  readonly rows: number;
  readonly layer: number;
} = {
  root: { station: 24, reach: [0.96, 0.95, 1, 0.94], bury: 24 },
  chords: widths.map(({ arm }) => arm),
  hostChords: widths.map(({ trunk }) => trunk),
  // The anterior crease sits just past the seed of the arm's traced loop.
  // Hold the skin surrounding the crease while fairing its short return.
  foldFill: { stationShare: 0.51, phase: 0.085, radiusMm: 12 },
  columns: 384,
  rows: 24,
  layer: 2,
};
