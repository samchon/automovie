/**
 * Visual surface property of a child occurrence driven by an assembly channel.
 *
 * Resolved during assembly to a material output (`IAutoMovieModelOutputMaterial`) on a
 * dedicated material instance for the targeted part occurrence so sibling parts sharing the
 * same base look are unaffected.
 */
export interface IAutoMoviePartOutputLook {
  readonly type: "look";

  /** Local occurrence key in the enclosing assembly's `uses` map. */
  readonly part: string;

  /** Explicit copy key addressing one element of a repeated use; omit for a single use or all copies. */
  readonly key?: string;

  /**
   * Surface property driven by the channel: `"opacity"` (`[0, 1]`), `"roughness"` (`[0, 1]`),
   * or `"emission"` (non-negative multiplier on the part's emissive radiance, resting at
   * `output.rest` or 1).
   */
  readonly property: "opacity" | "roughness" | "emission";
}
