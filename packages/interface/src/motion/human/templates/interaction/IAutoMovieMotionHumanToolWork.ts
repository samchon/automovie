/**
 * The work a one-handed tool does in cycles over a work point.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanToolWork {
  /**
   * The kind of work.
   *
   * - `hammer`: the face swings up about the wrist and lands on the work
   * - `saw`: the teeth run along the blade through the cut
   * - `stir`: the spoon circles upright inside a vessel
   * - `screwdriver`: the tip turns about the tool's own line
   */
  export type Kind = "hammer" | "saw" | "stir" | "screwdriver";
}
