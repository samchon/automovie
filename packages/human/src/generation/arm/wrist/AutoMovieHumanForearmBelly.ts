import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { HUMAN_FOREARM_BELLY_BELLY } from "../../../internal/arm/forearm-belly/HUMAN_FOREARM_BELLY_BELLY";
import { HUMAN_FOREARM_BELLY_FALL_FORTY } from "../../../internal/arm/forearm-belly/HUMAN_FOREARM_BELLY_FALL_FORTY";
import { HUMAN_FOREARM_BELLY_FALL_JUNCTION } from "../../../internal/arm/forearm-belly/HUMAN_FOREARM_BELLY_FALL_JUNCTION";
import { HUMAN_FOREARM_BELLY_JUNCTION } from "../../../internal/arm/forearm-belly/HUMAN_FOREARM_BELLY_JUNCTION";
import { humanForearmBellyEnd } from "../../../internal/arm/forearm-belly/humanForearmBellyEnd";
import { humanForearmBellyGirthAtJunction } from "../../../internal/arm/forearm-belly/humanForearmBellyGirthAtJunction";
import { humanForearmBellyPiece } from "../../../internal/arm/forearm-belly/humanForearmBellyPiece";

/**
 * The forearm's belly: the span from the elbow's distal edge to the
 * musculotendinous junction, the forearm's flexor and extensor masses.
 *
 * In the bind the forearm stands thumb forward, so the forward guide runs on
 * the radial border (the brachioradialis ridge), the lateral guide on the
 * extensor mass, the back guide on the subcutaneous ulnar border (a nearly flat
 * sector, its guides carrying near-zero curvature) and the medial guide on the
 * flexor mass. The girth rises once from the elbow to the belly, where the
 * forearm tape's relaxed maximum below the elbow is read (ISO 8559-1), then
 * falls once through the junction, steepest between 0.4 and 0.6 of the forearm.
 *
 * Read on f1, f2, m1 and m2 square to their own forearm (the centroid line of
 * their sections), as shares of the elbow centre to stylion, stylion taken at
 * each reference's least girth before the hand: the belly at 0.215 (45 to 63 mm
 * below the elbow on f1, m1 and m2; f2's is flat from the elbow), and the
 * girth's share of the way from the wrist tape up to the belly 0.872 at 0.4 and
 * 0.521 at 0.6. Rows are the medians. The span copies the distal-edge row from
 * the elbow span and owns the junction row, at 0.6, for the wrist span to copy.
 */
export namespace AutoMovieHumanForearmBelly {
  /** The belly, share of the elbow centre to stylion: fitted, median 0.215, spread 0.16. */
  export const BELLY = HUMAN_FOREARM_BELLY_BELLY;

  /** The junction row, share of the elbow centre to stylion: where the girth's steep fall ends (0.6). */
  export const JUNCTION = HUMAN_FOREARM_BELLY_JUNCTION;

  /** Girth at 0.4, share of the way from the wrist tape to the forearm tape: fitted, median 0.872, spread 0.11. */
  export const FALL_FORTY = HUMAN_FOREARM_BELLY_FALL_FORTY;

  /** Girth at the junction, same basis: fitted, median 0.521, spread 0.18. */
  export const FALL_JUNCTION = HUMAN_FOREARM_BELLY_FALL_JUNCTION;

  /** Girth at the junction, in the same units as the two tapes. */
  export function girthAtJunction(forearm: number, wrist: number): number {
    return humanForearmBellyGirthAtJunction(forearm, wrist);
  }

  /**
   * The row and girth knot at the junction, which this span owns and the wrist
   * span copies.
   *
   * @param inputs The fixed inputs.
   */
  export function end(
    inputs: IAutoMovieHumanArmPiece.IInputs,
  ): IAutoMovieHumanArmSpanEnd {
    return humanForearmBellyEnd(inputs);
  }

  /**
   * Build the span from the fixed inputs alone.
   *
   * @param inputs The fixed inputs.
   */
  export function piece(
    inputs: IAutoMovieHumanArmPiece.IInputs,
  ): IAutoMovieHumanArmPiece {
    return humanForearmBellyPiece(inputs);
  }
}
