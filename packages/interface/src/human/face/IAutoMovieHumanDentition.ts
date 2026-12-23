/**
 * Teeth of one person and the way they stand behind the lips, in millimetres
 * where nothing else is said. Every omitted measure takes the published mean of
 * adults. Both sides of a jaw are alike.
 */
export interface IAutoMovieHumanDentition {
  /**
   * Edge of the upper central incisors below the contact of the resting lips.
   *
   * @minimum -5
   * @maximum 12
   */
  incisorDisplay?: number;

  /**
   * Vertical overlap of the upper incisors over the lower ones. A negative
   * overlap is an open bite.
   *
   * @minimum -8
   * @maximum 8
   */
  overbite?: number;

  /**
   * Horizontal overlap of the upper incisors over the lower ones. A negative
   * overlap is an underbite.
   *
   * @minimum -6
   * @maximum 12
   */
  overjet?: number;

  /**
   * Distance between the mesiobuccal cusps of the upper first molars.
   *
   * @minimum 30
   * @maximum 75
   */
  intermolarWidth?: number;

  /**
   * Height of the palate over the occlusal plane at the first molars, against
   * the distance between them.
   *
   * @minimum 0.15
   * @maximum 0.7
   */
  palatalIndex?: number;

  /**
   * Rise of the occlusal plane backward from the Frankfort plane, in degrees.
   *
   * @minimum -5
   * @maximum 25
   */
  occlusalCant?: number;

  /**
   * Soft tissue over the upper incisors at the border of the vermilion.
   *
   * @minimum 5
   * @maximum 25
   */
  upperLipThickness?: number;

  /** Crowns of the upper jaw. */
  upper?: IAutoMovieHumanDentition.IQuadrant;

  /** Crowns of the lower jaw. */
  lower?: IAutoMovieHumanDentition.IQuadrant;
}

export namespace IAutoMovieHumanDentition {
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
     * @minimum 2
     * @maximum 20
     */
    width?: number;

    /**
     * Labiolingual or buccolingual depth, across the arch.
     *
     * @minimum 2
     * @maximum 20
     */
    depth?: number;

    /**
     * Height from the cervical line to the edge or the cusps.
     *
     * @minimum 2
     * @maximum 20
     */
    height?: number;

    /**
     * Mesiodistal width at the cervical line.
     *
     * @minimum 1
     * @maximum 20
     */
    neck?: number;
  }
}
