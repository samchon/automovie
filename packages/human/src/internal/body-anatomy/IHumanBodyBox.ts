/** Breadth, depth and girth of one level of the trunk, and what each leaves to the others. */
export namespace IHumanBodyBox {
  /** A trunk level whose breadth, depth and girth are all published. */
  export type Level = "chest" | "waist" | "hip";

  /** A section whose three measures are placed together: the levels of the trunk and the wrist. */
  export type Section = Level | "wrist";

  /** One section's three measure names. */
  export interface IFields {
    /** Its breadth, the front view's outline. */
    breadth: "chestBreadth" | "waistBreadth" | "hipBreadth" | "wristSkinBreadth";

    /** Its depth, the side view's outline. */
    depth: "chestDepth" | "waistDepth" | "buttockDepth" | "wristDepth";

    /** Its tape girth. */
    girth: "chestCircumference" | "waistCircumference" | "hipCircumference" | "wristCircumference";
  }

  /** One level's box and the girth the section takes in it, mm. */
  export interface IBox {
    /** The level. */
    level: Level;

    /** Breadth, mm. */
    breadth: number;

    /** Depth, mm. */
    depth: number;

    /** The person's girth, mm, supplied or defaulted. */
    girth: number;

    /**
     * Least perimeter of a convex section touching the box, `2 sqrt(W^2 +
     * D^2)`, mm.
     */
    rhombus: number;

    /** Greatest perimeter, the box's own, `2 (W + D)`, mm. */
    box: number;

    /**
     * The girth the section takes: the person's, held at the nearest end of the
     * range when it contradicts the box, mm.
     */
    tape: number;

    /**
     * Where the tape lies in the range, `(tape - rhombus) / (box - rhombus)`: 0
     * the rhombus, 1 the box. The trunk's fullness solve reads it.
     */
    fullness: number;
  }

  /**
   * Result of AutoMovieHumanBodyBox.range. The range of taut-tape perimeters of
   * a convex section touching all four sides of a box.
   *
   * @param breadth Box breadth, mm.
   * @param depth Box depth, mm.
   * @returns The rhombus's and the box's perimeters, mm.
   */
  export type RangeResult = [number, number];

  /** The person's own measures of one level, each undefined when it was not taken, mm. */
  export interface IPlaceSupplied {
    /**
     * Full transverse section breadth, millimetres. Undefined leaves this
     * measure to the owning section solve.
     */
    breadth: number | undefined;
    /**
     * Full front-to-back section depth, millimetres. Undefined leaves this
     * measure to the owning section solve.
     */
    depth: number | undefined;
    /**
     * Closed section tape length, millimetres. Undefined leaves this measure to
     * the owning section solve.
     */
    girth: number | undefined;
  }

  /** One level's measures, with those that were not taken held where the taken ones allow, mm. */
  export interface IPlaceResult {
    /** Full transverse section breadth, millimetres. */
    breadth: number;
    /** Full front-to-back section depth, millimetres. */
    depth: number;
    /** Closed section tape length, millimetres. */
    girth: number;
  }
}
