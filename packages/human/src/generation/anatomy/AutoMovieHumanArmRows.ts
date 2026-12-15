import type {
  AutoMovieHumanArmStation,
  IAutoMovieHumanArmPiece,
} from "@automovie/interface";

import { humanArmRowsRow } from "../../internal/arm/arm-rows/humanArmRowsRow";

/**
 * A span's shape row at a landmark station, from one table of the columns
 * that own its numbers, in the order {@link IAutoMovieHumanArmPiece.IRow}
 * states: the four guide lines (anterior, lateral, posterior, medial), each
 * the radius of the section there and its first and second derivative in the
 * section angle, and the four sectors between them (anterolateral,
 * posterolateral, posteromedial, anteromedial), each the fullness of the
 * sector's curve beyond the quintic Hermite of its two bounding lines
 * (`AutoMovieCorePolarSector`), all in units of the section's girth over
 * 2 pi. A line is the sector rule's guide: the sectors on either side meet it
 * with its own point, tangent and curvature. Values are the medians of the
 * four references f1, f2, m1 and m2, read on each skin square to its own bone
 * (the centroid line of its sections), the derivatives by least squares over
 * +-12 degrees about the angle; they are fitted, not derived. The columns
 * (Gray 1918):
 *
 * - the anterior line: the guide at the section's forward angle (0), the longitudinal line that runs on the biceps crest in the upper arm, through the cubital fossa at the elbow, on the radial border (the brachioradialis ridge) in the forearm and to the radial styloid at the wrist (Gray 1918).
 * - the lateral line: the guide at the section's lateral angle (a quarter turn), the longitudinal line that runs on the lateral intermuscular septum in the upper arm, the lateral epicondyle (with the radial head's dimple below it) at the elbow, the extensor mass in the forearm and the dorsal side of the wrist (Gray 1918).
 * - the posterior line: the guide at the section's back angle (a half turn), the longitudinal line that runs on the triceps in the upper arm, the olecranon at the elbow, the subcutaneous ulnar border in the forearm (a nearly flat stretch, its curvature near zero) and the ulnar styloid at the wrist (Gray 1918).
 * - the medial line: the guide at the section's medial angle (three quarters of a turn), the longitudinal line that runs on the medial intermuscular septum and the neurovascular groove in the upper arm, the medial epicondyle (the more prominent) at the elbow, the flexor mass in the forearm and the palmar side of the wrist (Gray 1918).
 * - the anterolateral sector: the skin between the anterior line (angle 0) and the lateral line (a quarter turn), the lateral half of the anterior compartment. In the upper arm it is the biceps' lateral head and the brachialis; at the elbow the mobile wad's origin; in the forearm the brachioradialis and the radial extensors (Gray 1918).
 * - the posterolateral sector: the skin between the lateral line (a quarter turn) and the posterior line (a half turn), the lateral half of the posterior compartment. In the upper arm it is the triceps' lateral head; at the elbow the lateral epicondyle's back and the anconeus; in the forearm the extensor mass (Gray 1918).
 * - the posteromedial sector: the skin between the posterior line (a half turn) and the medial line (three quarters of a turn), the medial half of the posterior compartment. In the upper arm it is the triceps' medial head and the ulnar nerve's path; at the elbow the olecranon's medial slope and the ulnar groove (concave); in the forearm the flexor carpi ulnaris over the ulnar border (Gray 1918).
 * - the anteromedial sector: the skin between the medial line (three quarters of a turn) and the anterior line (a full turn), the medial half of the anterior compartment. In the upper arm it is the biceps' medial belly and the neurovascular bundle's furrow; at the elbow the cubital fossa's medial wall; in the forearm the pronator-flexor mass (Gray 1918).
 *
 * A span owns where its rows stand (the walk length of every landmark); this
 * table owns what the rows say.
 */
export namespace AutoMovieHumanArmRows {
  /**
   * The row at a landmark station.
   *
   * @param station The landmark station.
   * @param s Walk length of the station, mm.
   * @returns The row, its channels in the order `IAutoMovieHumanArmPiece.IRow` states.
   */
  export function row(
    station: AutoMovieHumanArmStation,
    s: number,
  ): IAutoMovieHumanArmPiece.IRow {
    return humanArmRowsRow(station, s);
  }
}
