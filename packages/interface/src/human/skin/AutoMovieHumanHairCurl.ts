/**
 * L'Oreal's eight fibre-shape classes. The diameter of the circle a free hair
 * matches defines classes I to IV. Classes V to VIII all curve below 1.2 cm,
 * and no label defines a helix radius or pitch. Serialized labels remain I
 * through VIII.
 *
 * References: M. Richena et al. 2025, doi:10.1111/ics.13057, for the diameters;
 * V. Callender et al. 2026, doi:10.1111/jocd.70828, for the classes.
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
