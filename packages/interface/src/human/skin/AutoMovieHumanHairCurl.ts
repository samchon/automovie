/**
 * L'Oreal's eight fibre-shape classes, as recorded in Human's
 * docs/anatomy/hair.md. The diameter of the circle a free hair matches defines
 * classes I to IV. Classes V to VIII all curve below 1.2 cm, and no label
 * defines a helix radius or pitch. Serialized labels remain I through VIII.
 */
export type AutoMovieHumanHairCurl =
  /** L'Oreal curl class I, a curve diameter above 10.8 cm. */
  | "I"
  /** L'Oreal curl class II, a curve diameter from 5.7 to 10.8 cm. */
  | "II"
  /** L'Oreal curl class III, a curve diameter from 3.1 to 5.7 cm. */
  | "III"
  /** L'Oreal curl class IV, a curve diameter from 1.2 to 3.1 cm. */
  | "IV"
  /**
   * L'Oreal curly/coily class V, distinguished using curl index, waves and
   * twists as well as diameter.
   */
  | "V"
  /**
   * L'Oreal curly/coily class VI, distinguished using curl index, waves and
   * twists as well as diameter.
   */
  | "VI"
  /**
   * L'Oreal curly/coily class VII, distinguished using curl index, waves and
   * twists as well as diameter.
   */
  | "VII"
  /**
   * L'Oreal curly/coily class VIII, distinguished using curl index, waves and
   * twists as well as diameter.
   */
  | "VIII";
