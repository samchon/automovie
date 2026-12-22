/** The part leaves and faces one admitted subtree produces. */
export interface IAdmitConstructionNames {
  /** Declared or source-supplied part names. */
  views: Set<string>;

  /** Part and blend face names. */
  faces: Set<string>;
}
