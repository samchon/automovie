/**
 * How the polygon man of a person is dressed for a picture. Nothing here changes the
 * body or its joints. Omitted, it is bald, without a face and of light clay.
 */
export interface IAutoMovieHumanPolygonLook {
  /**
   * Colours of single parts by their id, as sRGB hex `#RRGGBB`. The other parts keep
   * the clay. A name that no part has colours nothing, and a warning tells it.
   */
  readonly colors?: Readonly<Record<string, string>>;

  /**
   * Whether the head has a drawn face: eyes, brows, a nose and a mouth. They follow the
   * weights of the face and the turns of the eyes in the rig of the person. Omitted, none.
   */
  readonly face?: boolean;

  /** Coarse hair on the head. Omitted, none. */
  readonly hair?: IAutoMovieHumanPolygonLook.IHair;
}

export namespace IAutoMovieHumanPolygonLook {
  /** A cap over the upper head, with or without a bun. */
  export interface IHair {
    /**
     * Its colour as an sRGB hex `#RRGGBB`.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    readonly color: string;

    /** The usual `bun` of a style: none for `crop`, one at the back for `bun`. */
    readonly style: "crop" | "bun";

    /** The bun, or `null` for none. Omitted, that of `style`. */
    readonly bun?: IBun | null;
  }

  /** A ball of hair on the head, in shares of the extents of the head. */
  export interface IBun {
    /**
     * Its radius over the width of the head.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** How far its middle lies above that of the head, over the height of the head. */
    readonly rise: number;

    /** How far its middle lies behind that of the head, over the depth of the head. */
    readonly back: number;
  }
}
