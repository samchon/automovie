import type { IAutoMovieRigSymmetry } from "../../rig/IAutoMovieRigSymmetry";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";
import type { IAutoMovieModelShapeExtrusion } from "./IAutoMovieModelShapeExtrusion";

/**
 * A sequence of named declarations that share an index. Each body adds to the
 * surrounding declaration. A nested group can also refer to its outer indices.
 *
 * For an index named `i`, use `{i}` in a key, id or reference, or
 * `{ dimension: "{i}" }` for its numeric value. Ordinary text is literal.
 * `previous` and `next` take one step, `first` and `last` name the endpoints,
 * and `count` is the valid input before adding `extra`, or zero in the case
 * of an invalid input. Across nested groups `flat` numbers members in row-major
 * order from zero and `number` from one. `half` is the size of either half,
 * rounded down. `middle` is the middle index or the earlier of the two central
 * indices for an even number of members. At each member, `{i.reverse}` gives
 * the index the same distance from the other end, `first + last - i`, for
 * either an odd or an even number of members.
 */
export interface IAutoMovieCountedGroup<Body> {
  /** The input and its limits, checked before adding or naming any members. */
  readonly count: IAutoMovieCountedGroup.ICount;

  /** Identifier distinct from the indices of all enclosing groups. */
  readonly index: string;

  /** Integer index of the first member. Defaults to zero. */
  readonly first?: number;

  /** Integer added to the valid count to obtain the number of members. Defaults to zero. */
  readonly extra?: number;

  /**
   * Fill sections in order, stopping after `count` members, even partway
   * through a row. With sections, `extra` must be zero. The count cannot
   * exceed the combined capacity of the sections. Each row count is checked
   * even in unused sections, and an invalid row count contributes no places.
   *
   * For an index named `i`, `{i.section}`, `{i.row}` and `{i.column}` start
   * at zero. Rows restart in each section and columns restart in each row.
   * The member number `{i.number}` continues across section boundaries.
   */
  readonly sections?: readonly IAutoMovieCountedGroup.ISection<Body>[];

  /** Contributions at every index. */
  readonly each?: Body;

  /** Contributions at the first index only. */
  readonly atFirst?: Body;

  /** Contributions at the second member, if there is one. */
  readonly atSecond?: Body;

  /** Contributions where a predecessor exists. */
  readonly afterFirst?: Body;

  /** Contributions where a successor exists. */
  readonly beforeLast?: Body;

  /** Contributions at the last index only. */
  readonly atLast?: Body;

  /** Contributions once when the count fails validation or there are no members. */
  readonly empty?: Body;

  /** Contributions at even indices. */
  readonly even?: Body;

  /** Contributions at odd indices. */
  readonly odd?: Body;

  /** Once for a valid even number of members, including zero, before visiting any member. */
  readonly evenCount?: Body;

  /** Once for a valid odd number of members, before visiting any member. */
  readonly oddCount?: Body;

  /** First half of the sequence, excluding a lone middle member. */
  readonly firstHalf?: Body;

  /** Last half of the sequence, excluding a lone middle member. */
  readonly lastHalf?: Body;

  /** Only the middle member of a sequence with an odd number of members. */
  readonly atMiddle?: Body;

  /**
   * For an even ring, contribute only where the reflected member differs.
   * Reflection sends the first member to its opposite and reverses the order.
   * The token `{i.reflected}` names that member in the same index range.
   */
  readonly whenReflected?: Body;

  /** Nonempty cycle of bodies, starting with the first entry at the first member. */
  readonly cycle?: readonly Body[];
}

export namespace IAutoMovieCountedGroup {
  /** Rows with the same sequence of declarations in each row. */
  export interface ISection<Body> {
    /** Number of rows, subject to this section's own limits. */
    readonly count: ICount;

    /** One body per column in order. The row must be nonempty. */
    readonly each: readonly Body[];
  }

  /** A raw integer input with inclusive bounds. Reusing the same input shares its finding. */
  export interface ICount {
    /** Name of the input in a finding. */
    readonly name: string;
    /** Stated value before any expansion. */
    readonly value: number;
    /** Smallest valid value. */
    readonly least: number;
    /** Largest valid value, at most 4,294,967,295. Omission uses that upper bound. */
    readonly most?: number;
    /**
     * Number of members in each complete repetition. The raw count must
     * be divisible by this positive safe integer before adding `extra`.
     * Omission permits every whole count within the bounds.
     *
     * @minimum 1
     * @maximum 9007199254740991
     * @multipleOf 1
     */
    readonly multipleOf?: number;
    /**
     * Optional shared limit for two sequences. Reserve the peer's stated count
     * if it is a whole number between its minimum and `total - least`,
     * inclusive. Otherwise reserve its minimum. This count must fit the
     * remaining places as well as `most`.
     */
    readonly budget?: {
      /** Whole number of places, at least the sum of both minima. */
      readonly total: number;
      /** Other sequence's raw count and minimum. */
      readonly peer: Pick<ICount, "value" | "least">;
    };
    /** Why this count is required. */
    readonly reason: string;
  }

  /** Numeric references scoped to the enclosing groups. */
  export type Index<Name extends string = string> =
    | `{${Name}}`
    | `{${Name}.${"previous" | "next" | "first" | "last" | "middle" | "reverse" | "reflected"}}`
    | `{${Name}.${"count" | "half" | "flat" | "number"}}`
    | `{${Name}.${"section" | "row" | "column"}}`;

  /** Additional outlines keyed by extruded model part or assembly leaf. */
  export type Holes<Dimension extends string = string> = Readonly<
    Record<
      string,
      IAutoMovieModelDeclaration.IBind<
        NonNullable<IAutoMovieModelShapeExtrusion["holes"]>,
        Dimension | Index
      >
    >
  >;

  /** Pairs and coordinate maps appended to existing rig symmetries by id. */
  export type Symmetries<Dimension extends string = string> = Readonly<
    Record<
      string,
      IAutoMovieModelDeclaration.IBind<
        Partial<Pick<IAutoMovieRigSymmetry, "parts" | "values">>,
        Dimension | Index
      >
    >
  >;
}
