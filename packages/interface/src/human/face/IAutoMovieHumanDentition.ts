/**
 * Teeth of one person and the way they stand behind the lips, in millimetres
 * where nothing else is said. Every omitted measure takes the published mean of
 * adults.
 */
export interface IAutoMovieHumanDentition {
  /**
   * Tooth set carried in each jaw: `"permanent"` (28 teeth, seven per quadrant)
   * or `"deciduous"` (20 primary teeth, five per quadrant without premolars).
   * Absent: `"permanent"`.
   */
  set?: "permanent" | "deciduous";

  /**
   * Edge of the upper central incisors below the contact of the resting lips.
   */
  incisorDisplay?: number;

  /**
   * Vertical overlap of the upper incisors over the lower ones. A negative
   * overlap is an open bite.
   */
  overbite?: number;

  /**
   * Horizontal overlap of the upper incisors over the lower ones. A negative
   * overlap is an underbite.
   */
  overjet?: number;

  /**
   * Distance between the mesiobuccal cusps of the upper first molars.
   *
   * @exclusiveMinimum 0
   */
  intermolarWidth?: number;

  /**
   * Height of the palate over the occlusal plane at the first molars, against
   * the distance between them.
   *
   * @exclusiveMinimum 0
   */
  palatalIndex?: number;

  /**
   * Rise of the occlusal plane backward from the Frankfort plane, in degrees.
   *
   * @minimum -90
   * @maximum 90
   */
  occlusalCant?: number;

  /**
   * Soft tissue over the upper incisors at the border of the vermilion.
   *
   * @exclusiveMinimum 0
   */
  upperLipThickness?: number;

  /** Crowns of the upper jaw, on both sides. */
  upper?: IAutoMovieHumanDentition.IQuadrant;

  /** Crowns of the lower jaw, on both sides. */
  lower?: IAutoMovieHumanDentition.IQuadrant;

  /** Measures that only the person's left side has. They stand over those of both sides. */
  left?: IAutoMovieHumanDentition.ISide;

  /** Measures that only the person's right side has. They stand over those of both sides. */
  right?: IAutoMovieHumanDentition.ISide;

  /**
   * Teeth that the person does not have, each `upper|lower.left|right.<tooth>`, such as
   * `upper.left.canine`. The gum closes over the ridge at such a place, and its neighbours
   * keep theirs. Absent: none is missing.
   */
  missing?: readonly string[];

  /** The gums. Absent: the means of adults. */
  gum?: IAutoMovieHumanDentition.IGum;
}

export namespace IAutoMovieHumanDentition {
  /** Crowns of one side of the mouth. */
  export interface ISide {
    /** Crowns of the upper jaw. */
    upper?: IQuadrant;

    /** Crowns of the lower jaw. */
    lower?: IQuadrant;
  }

  /** Form of the gums. */
  export interface IGum {
    /**
     * Thickness of the free gum outside a crown, millimetres. Absent: 1.
     *
     * @exclusiveMinimum 0
     */
    thickness?: number;

    /**
     * Height of the gum between two teeth, as a share of the crowns' height. Absent: 0.42.
     *
     * @minimum 0
     */
    papilla?: number;
  }

  /** Crowns of one half of a jaw, from the middle backward. */
  export interface IQuadrant {
    centralIncisor?: ICrown;

    lateralIncisor?: ICrown;

    canine?: ICrown;

    firstPremolar?: ICrown;

    secondPremolar?: ICrown;

    firstMolar?: ICrown;

    secondMolar?: ICrown;
  }

  /** Measures of one crown. */
  export interface ICrown {
    /**
     * Mesiodistal width, along the arch.
     *
     * @exclusiveMinimum 0
     */
    width?: number;

    /**
     * Labiolingual or buccolingual depth, across the arch.
     *
     * @exclusiveMinimum 0
     */
    depth?: number;

    /**
     * Height from the cervical line to the edge or the cusps.
     *
     * @exclusiveMinimum 0
     */
    height?: number;

    /**
     * Mesiodistal width at the cervical line.
     *
     * @exclusiveMinimum 0
     */
    neck?: number;

    /**
     * Turn about the crown's long axis, degrees. A positive turn brings the end nearer to the
     * middle of the mouth outward. Absent: 0, square to the arch.
     *
     * @minimum -180
     * @maximum 180
     */
    turn?: number;

    /**
     * Height lost from the edge or the cusps, millimetres. Absent: 0. Where nothing of the crown
     * would be left, a stump of a twentieth of it stands.
     *
     * @minimum 0
     */
    wear?: number;

    /**
     * Root that the gum leaves bare, millimetres below the cervical line. Absent: 0.
     *
     * @minimum 0
     */
    recession?: number;
  }
}
