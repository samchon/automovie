import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/** What the cosine passes one by where the slider goes as far past its stroke as 0.001 radians of the crank move it. */
const PAST_STROKE: number = 0.001 ** 2 / 2;

/*
 * A crank-slider's crank, radians past its dead centre, from its slider, on
 * the half turn from the farthest place to the nearest. The crank pin is where
 * the crank's circle about the axis meets the rod's circle about the slider's
 * pin S = (x, e): with d = |S| and α its angle,
 * cos(φ − α) = (r² + d² − l²) / (2 r d), and that half turn takes φ − α in
 * [0, π].
 */
export function prepareCrankSliderTurn(
  r: number,
  l: number,
  e: number,
  path: string = "$input.slider",
): (slider: number) => IAutoMovieResult<number, IAutoMovieConstraintError, null> {
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  const near: number = Math.sqrt((l - r) * (l - r) - e * e) - far;
  const dead: number = asinBinary64(e / (l + r));
  return (
    slider: number,
  ): IAutoMovieResult<number, IAutoMovieConstraintError, null> => {
    const x: number = slider + far;
    const d: number = hypotBinary64(x, e);
    const cosine: number = (r * r + d * d - l * l) / (2 * r * d);
    // The rod constraint selects one root, as in MuJoCo da8449a's
    // engine_core_smooth.c slider-crank transmission. The positive root keeps
    // the pin ahead of the axis. Its distance d also fits the reflected pin.
    // At a dead centre the crank stands still for the slider, so the accuracy of an angle allows it a little more way.
    if (x <= 0 || Math.abs(cosine) - 1 > PAST_STROKE)
      return {
        success: false,
        value: null,
        errors: [{
          domain: "constraint", kind: "range", severity: "error", path,
          value: slider,
          expected: "A slider position on the forward half turn.",
          feasible: { kind: "range", minimum: near, maximum: 0, unit: "m" },
          reason: `Crank-slider value ${slider} lies outside its stroke [${near}, 0]`,
          fix: "Keep the slider within the crank stroke.",
        }],
      };
    return {
      success: true,
      value: atan2Binary64(e, x) + acosBinary64(Math.min(1, Math.max(-1, cosine))) - dead,
    };
  };
}
