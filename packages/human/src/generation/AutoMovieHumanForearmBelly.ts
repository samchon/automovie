import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { AutoMovieHumanArmRows } from "./AutoMovieHumanArmRows";
import { AutoMovieHumanElbowSpan } from "./AutoMovieHumanElbowSpan";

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
  export const BELLY: number = 0.215;

  /** The junction row, share of the elbow centre to stylion: where the girth's steep fall ends (0.6). */
  export const JUNCTION: number = 0.6;

  /** Girth at 0.4, share of the way from the wrist tape to the forearm tape: fitted, median 0.872, spread 0.11. */
  export const FALL_FORTY: number = 0.872;

  /** Girth at the junction, same basis: fitted, median 0.521, spread 0.18. */
  export const FALL_JUNCTION: number = 0.521;

  /** Girth at the junction, in the same units as the two tapes. */
  export function girthAtJunction(forearm: number, wrist: number): number {
    return wrist + FALL_JUNCTION * (forearm - wrist);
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
    const s: number = inputs.axis.fore(JUNCTION * inputs.stylion);
    const { forearm, wrist } = inputs.tapes;

    return {
      row: AutoMovieHumanArmRows.row("f0.6", s),
      knot: [s, girthAtJunction(forearm, wrist)],
    };
  }

  /**
   * Build the span from the fixed inputs alone.
   *
   * @param inputs The fixed inputs.
   */
  export function piece(
    inputs: IAutoMovieHumanArmPiece.IInputs,
  ): IAutoMovieHumanArmPiece {
    const near: IPieceNear =
      AutoMovieHumanElbowSpan.end(inputs);
    const far: IPieceFar =
      end(inputs);
    const { forearm, wrist } = inputs.tapes;
    function at(share: number): number {
      return inputs.axis.fore(share * inputs.stylion);
    }
    const belly: number = at(BELLY);
    const forty: number = at(0.4);
    function girthsAtWrist(wrist: number): readonly number[] {
      return [
        near.knot[1],
        forearm,
        wrist + FALL_FORTY * (forearm - wrist),
        girthAtJunction(forearm, wrist),
      ];
    }
    const girths: readonly number[] = girthsAtWrist(wrist);

    return {
      name: "forearm-belly",
      from: "elbow distal edge",
      to: "musculotendinous junction",
      walk: [near.row.s, far.row.s],
      rows: [
        near.row,
        AutoMovieHumanArmRows.row("f0.22", belly),
        AutoMovieHumanArmRows.row("f0.4", forty),
        far.row,
      ],
      knots: [
        near.knot,
        [belly, girths[1]!],
        [forty, girths[2]!],
        [far.knot[0], girths[3]!],
      ],
      girthsAtWrist,
    };
  }

  interface IPieceNear {
    row: IAutoMovieHumanArmPiece.IRow;
    knot: [number, number];
  }

  interface IPieceFar {
    row: IAutoMovieHumanArmPiece.IRow;
    knot: [number, number];
  }
}
