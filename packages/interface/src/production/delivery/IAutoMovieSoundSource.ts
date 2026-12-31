/**
 * Reference to a staged body, site, or spatial region whose motion and place
 * drive a spoken line, sound cue, or room tone's derived position and room
 * (#8847).
 */
export interface IAutoMovieSoundSource {
  /** Whether the sound emanates from a staged body, a named site, or a spatial region. */
  readonly type: "body" | "site" | "region";

  /** Path segments identifying the body, site, or region in the scene. */
  readonly path: readonly [string, ...string[]];

  /**
   * Optional actor selection when a speaker binds multiple actors: one actor id
   * or `"middle"` for their midpoint. Omitted reports ambiguity and takes the
   * first bound actor.
   */
  readonly actor?: string;

  /**
   * Spatial spread in metres for a region source so an extended surface does
   * not collapse to a single point.
   *
   * @minimum 0
   */
  readonly spreadMeters?: number;

  /**
   * Distance in metres at which the source has its nominal level. Applied once
   * along the path from source to mix; omitted disables distance attenuation.
   *
   * @exclusiveMinimum 0
   */
  readonly referenceMeters?: number;
}
