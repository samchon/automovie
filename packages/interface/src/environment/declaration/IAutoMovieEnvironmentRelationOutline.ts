import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/**
 * Placement of keyed members along the plan outline of one named piece or a
 * named group of touching pieces sharing one common outline.
 *
 * The outline is read from the compiled piece(s) in their own plan. The gap is
 * measured from the outline to each member's origin, and {@link clearance}
 * states the least distance required between the solids of both. Keys that do
 * not fit at the stated {@link spacing} are reported while the others stand.
 */
export interface IAutoMovieEnvironmentRelationOutline {
  /** Discriminator. */
  readonly type: "outline";

  /**
   * Piece identifier or non-empty list of touching piece identifiers whose
   * compiled plan union defines the outline.
   */
  readonly of: string | readonly [string, ...string[]];

  /**
   * Ordered unique keys of the members placed along the offset outline.
   *
   * @minItems 1
   * @uniqueItems
   */
  readonly keys: readonly [string, ...string[]];

  /**
   * Distance in metres from the compiled outline to each member's origin.
   *
   * @minimum 0
   */
  readonly gap: number;

  /**
   * Least distance in metres between the solids of each member and the outline
   * pieces. Absent, no extra solid clearance beyond contact is demanded.
   *
   * @minimum 0
   */
  readonly clearance?: number;

  /**
   * Replace the supplied model at each listed literal key. A missing entry
   * inherits the shared model. The member keeps its station and identity.
   */
  readonly byKey?: Readonly<Record<string, IAutoMovieEnvironmentModelSource>>;

  /** Direction of each member's local `+Z` relative to the outline normal. */
  readonly facing: "toward" | "away";

  /**
   * Arc-length spacing in metres between neighbouring members along the offset
   * outline. Absent, members are spaced evenly around the full offset outline.
   *
   * @exclusiveMinimum 0
   */
  readonly spacing?: number;
}
