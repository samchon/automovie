/** A terminal arena slide on both hind feet. */
export interface IEquineFootworkSlideStop {
  /** Selects this technique: a sliding stop. */
  kind: "slide-stop";
  /** Seconds from the first slide cue through the terminal stop. */
  duration: number;
  /** Seconds allotted to blend from the stride to the two-hindfoot slide. */
  entry: number;
  /** Authored model-space advance of the hind footprints, metres. */
  advance: number;
}
