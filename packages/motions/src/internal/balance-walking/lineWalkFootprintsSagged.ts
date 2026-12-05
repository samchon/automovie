import { AutoMovieEngineGravity } from "@automovie/engine";

import { LINE_WALK_FOOTPRINTS_LOAD } from "./LINE_WALK_FOOTPRINTS_LOAD";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a sagging line.
 *
 * The walker's weight at the middle needs a tension `W L / (4 sag)`, refused
 * beyond the line's working load `LOAD`.
 *
 * @param mass The walker's mass, kilograms.
 * @param half Half the line's length, metres; infinite for no ends.
 * @param sag The line's sag, metres.
 * @throws When the tension exceeds the working load.
 */
export function lineWalkFootprintsSagged(mass: number, half: number, sag: number): void {
  if (sag <= 0 || half >= Infinity) return;
  const tension: number =
    (mass * AutoMovieEngineGravity.STANDARD * 2 * half) / (4 * sag);
  if (tension > LINE_WALK_FOOTPRINTS_LOAD) {
    const least: number =
      (mass * AutoMovieEngineGravity.STANDARD * 2 * half) / (4 * LINE_WALK_FOOTPRINTS_LOAD);
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "sag",
      value: sag,
      feasible: { kind: "range", minimum: least, maximum: null, unit: "m" },
      reason: `a ${(2 * half).toFixed(1)} m line sagging ${sag} m needs ${(tension / 1000).toFixed(1)} kN, beyond its ${LINE_WALK_FOOTPRINTS_LOAD / 1000} kN working load`,
      fix: `let it sag at least ${least.toFixed(2)} m, or shorten the span`,
    });
  }
}
