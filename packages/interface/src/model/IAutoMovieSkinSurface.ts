/**
 * What one pose does to the rest surface of a skin: the displacements of its correctives, its
 * contact and its strain.
 *
 * All of it is at rest, before the joints move the skin, and in the order of the vertices of the
 * mesh. So two surfaces blend by their numbers alone.
 */
export interface IAutoMovieSkinSurface {
  /**
   * Displacement of each vertex in the reach of the correctives, xyz in `unit`s. Empty for a skin
   * without correctives.
   */
  readonly corrected: Int16Array;

  /** Metres of one step of a corrected displacement. */
  readonly unit: number;

  /**
   * What the displacement adds to the unit normal of each vertex in the reach of the correctives,
   * xyz in 16,383ths. The joints turn it with the vertex. It is zero where nothing is displaced.
   */
  readonly shading: Int16Array;

  /** Vertices that the contact or the strain moved. */
  readonly vertices: Int32Array;

  /** Displacement of each entry of `vertices`, xyz in metres. */
  readonly shifts: Float64Array;

  /** Vertices whose normal the strain changes. */
  readonly shaded: Int32Array;

  /** What the strain adds to the unit normal of each entry of `shaded`, xyz, as in `shading`. */
  readonly turns: Float32Array;

  /** What the surface does not meet of its strain, contact, correctives and garments. Absent where it meets all. */
  readonly missed?: IAutoMovieSkinSurface.IMiss;
}
export namespace IAutoMovieSkinSurface {
  /** What was asked of a skin and is not met. Its surface is the best that was reached. */
  export interface IMiss {
    /** Share of the load of the fit to the driven shape that is left over, from 0 to 1. It is 0 where the fit has settled. */
    readonly load: number;

    /** Whether a triangle is longer in one direction than the strain allows. Fixed corners that lie too far apart leave no other shape. */
    readonly stretched: boolean;

    /** Whether the bound against triangles that lean or turn over was given up, because the bound of the stretch could not hold beside it. */
    readonly leaned: boolean;

    /**
     * Vertices whose joints press the skin flat, so that no displacement at rest gives them their whole shift. They have the nearest
     * one. A reader of posed positions has none, because it needs no displacement at rest.
     */
    readonly flat: number;

    /**
     * Greatest distance, metres, by which a posed vertex stays short of what the correctives, the garments or the contact
     * ask of it, each taken by itself. The first two are limited where the joints press the skin nearly flat. A contact is
     * where its whole push would turn a face over, or where no way leads out, and counts from the deviation of its fields
     * up. Absent where nothing is limited.
     */
    readonly short?: number;

    /**
     * Greatest length by which a unit normal stays short of its change where the joints press the skin nearly flat. The normal
     * is off by an angle whose sine is at most that. Absent where none is limited.
     */
    readonly dulled?: number;

    /** What the fit of garments found wrong at this pose, one sentence each. Absent for any other skin. */
    readonly faults?: readonly string[];
  }
}
