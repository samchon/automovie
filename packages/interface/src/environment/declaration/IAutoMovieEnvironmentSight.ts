import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";

/**
 * Demanded visibility relation between two regions or anchors of a place across
 * declared states, judged through openings as met, broken or undecided.
 *
 * Moves neither boundaries nor cameras.
 */
export interface IAutoMovieEnvironmentSight {
  /** Literal identifier unique among sibling sight demands. */
  readonly id: string;

  /** Source observer anchor or region path in the enclosing place. */
  readonly from: readonly [string, ...string[]];

  /** Target anchor or region path evaluated for visibility from {@link from}. */
  readonly to: readonly [string, ...string[]];

  /**
   * Required visible share of {@link to} as seen from {@link from}:
   * `"at-least"` demands visibility of at least {@link share}, and `"at-most"`
   * demands concealment leaving at most {@link share} visible.
   */
  readonly bound: "at-least" | "at-most";

  /**
   * Demanded visible fraction in `[0, 1]`.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly share: number;

  /**
   * Named choice states under which this sight demand is evaluated. Absent,
   * evaluated in the place's active state.
   */
  readonly states?: readonly Readonly<Record<string, string>>[];

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}
