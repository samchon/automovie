import type { IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";

import * as implementation from "../internal/body-anatomy/humanReferenceOutlines";

/**
 * Outline data between the published measures that size the view parts:
 * private-reference knot tables and the separately cited public upper-lid
 * Bézier control points, {@link SHIN_UPPER_LID}.
 *
 * Estimated from the private reference set (f1, f2, m1 and m2, aggregated as
 * normalized ratios, `.references/curves`); no published source carries these
 * shapes. Each table names the reading that produced it under
 * `test/src/features/human/estimate/`, its normalization, and its consumer;
 * each row is a station share and the mean of each column over the people the
 * station read on, with its SD over them. A cell is kept when read on at least
 * two people with an SD of at most 0.25 of its normalizing measure (the
 * per-stature mass tables: at most its mean's magnitude); a station whose
 * reading fell apart across the people, as where the pack's arcs miss a side,
 * leaves that cell out and the column reads through from its neighbours. A
 * table whose rows are empty would wait for its reading's run, and its reader
 * reports that rather than inventing a shape.
 *
 * Scaling: the private tables contain shares of the person's own measures;
 * stations are shares between landmarks. SHIN_UPPER_LID instead retains its
 * published photo-scale millimetres and pupil datum for an explicit mapping.
 *
 * @evidence contracts/common.md#principled-implementation Separates observed normalized outlines from published upper-lid control points and states every datum and missing-cell rule.
 * @evidence contracts/common.md#clear-and-simple-design One namespace publishes fixed data and one linear reader; builders own their geometric mapping.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No generated output or individual reference coordinates enter; the public lid data has no person branch or fitted compensation.
 * @evidence contracts/common.md#meaningful-documentation Names provenance, units, normalization, consumers and the incomplete observations.
 * @evidence contracts/performance.md#efficient-algorithms For c columns and n rows the reader checks column membership, filters rows and scans retained rows, O(c+n) time and O(n) temporary space; fixed data performs no geometry work.
 * @evidence contracts/performance.md#reuse-equivalent-work Consumers share the same module tables and public control record, without an output-dependent cache or copied coefficients.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Each module instance owns fixed table literals; the reader's filtered row references are call-local, and neither data nor functions retain a figure or source pack.
 */
export namespace AutoMovieHumanReferenceOutlines {
  /**
   * Shin et al. 2025, PLOS One e0316714, S3 Appendix's executed cubic matrices
   * P2 (female) and P1 (male), not its inconsistent example prose. Points are
   * [temporal-to-nasal, superior] in photo-scale mm about the pupil; a 12 mm
   * corneal diameter supplies scale. Endpoints span the medial commissure to
   * lateral canthus, not an unoccluded 3D en-ex measurement. Sex assignment is
   * inferred by matching the published widths and peaks.
   * `head/AutoMovieHumanHeadEyeParts` maps the chord and its residual to the
   * supplied 3D endpoint chord and pupil-aligned margin separation; this is
   * upper margin only, not an absolute pupil-elevation measurement. Its
   * normalized source parameter is Bezier t: mapped values and first/ second
   * jets declare that same cubic, not a sparse natural-spline refit. Final loft
   * interpolation and the separate AP/lower paths remain distinct. Source and
   * limitations: `docs/sources/shin-2025-upper-eyelid-contour.md`.
   */
  export const SHIN_UPPER_LID = implementation.SHIN_UPPER_LID;

  /** The trunk's outline along its height. */
  export const TRUNK = implementation.TRUNK;

  /** The head mass's outline along its height. */
  export const HEAD = implementation.HEAD;

  /** The forearm's section along it, wrist 0 to elbow 1. */
  export const FOREARM = implementation.FOREARM;

  /** The upper arm's section along it, elbow 0 to the axilla 1. */
  export const UPPER_ARM = implementation.UPPER_ARM;

  /** The foot's outline along its axis, heel 0 to toe 1. */
  export const FOOT = implementation.FOOT;

  /** The face's midline profile and front contour, nasion 0 to menton 1. */
  export const FACE = implementation.FACE;

  /**
   * The breast's profile about the bust point, -1 down or medial to 1 up or
   * lateral.
   */
  export const BREAST = implementation.BREAST;

  /** The gluteal mass's profile about the buttock point, as the breast's. */
  export const GLUTEAL = implementation.GLUTEAL;

  /** The ear's side outline, lobule 0 to top 1. */
  export const EAR = implementation.EAR;

  /** The palpebral fissure, medial canthus 0 to lateral 1. */
  export const FISSURE = implementation.FISSURE;

  /** The lips' front-view half width, subnasale 0 to the lower lip's foot 1. */
  export const LIPS = implementation.LIPS;

  /** The shank's lateral share about its bone line, ankle 0 to knee 1. */
  export const SHANK_SPLIT = implementation.SHANK_SPLIT;

  /**
   * The thigh's lateral share about the femur's line, knee 0 toward the crotch
   * 1.
   */
  export const THIGH_SPLIT = implementation.THIGH_SPLIT;

  /**
   * The breast's footprint about the bust point, women. The lateral edge is
   * where the setback reaches the amplitude, and the chest wall curves back
   * laterally, so the lateral edge is the near bound of the base, not the
   * anterior axillary line.
   */
  export const BREAST_FOOTPRINT = implementation.BREAST_FOOTPRINT;

  /**
   * The gluteal mass's footprint about the buttock's most posterior point,
   * women and men apart, as {@link BREAST_FOOTPRINT}: the wall's line runs from
   * the gluteal fold to the back hull's first vertex toward iliocristale, the
   * medial edge toward the cleft. The down edge's spread is near its mean in
   * women (the fold reads at varying depth on the leg's sections).
   */
  export const GLUTEAL_FOOTPRINT = implementation.GLUTEAL_FOOTPRINT;

  /**
   * A table's column at a share, linear between the rows that keep the column
   * and held beyond them. Rows must have finite numeric values and strictly
   * increasing shares; this reader does not validate those numeric premises.
   *
   * @param table The table.
   * @param column One of its columns.
   * @param share Finite station share; values outside the retained range are
   *   held at its endpoints.
   * @returns The value at the share.
   * @throws When the table's rows wait for their reading's run, the column is
   *   not the table's, or no row keeps it.
   * @evidence contracts/common.md#principled-implementation Filters retained cells, holds the first/last value outside their range and uses affine interpolation between finite, strictly ordered station rows.
   * @evidence contracts/common.md#clear-and-simple-design One scalar reader serves all tables and reports absent tables, undeclared columns and columns with no observations.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Fills no source cell and has no person, fixture, curve-fit or expected-output branch; interpolation remains a derived value.
   * @evidence contracts/common.md#meaningful-documentation States interpolation, endpoint holding, numeric premises and the three unavailable-data errors.
   * @evidence contracts/performance.md#efficient-algorithms For c declared columns and n rows, membership plus filtering and a retained-row scan cost O(c+n) time and O(n) temporary references; small literal tables need no index or persistent cache.
   * @evidence contracts/performance.md#reuse-equivalent-work All callers read the same module tables, while each column/share lookup is call-local; no cache assumes equivalent tables or hides mutable input changes.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The filtered array and row references live only during this call; a scalar result retains no table, figure or source pack.
   */
  export function at(
    table: IAutoMovieHumanReferenceOutlineTypes.ITable,
    column: string,
    share: number,
  ): number {
    return implementation.at(table, column, share);
  }
}
