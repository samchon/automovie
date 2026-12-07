/** The least remaining allowance of a member pair at one second. */
export interface IHumanGroupMargin {
  /** Metres either body may still travel toward the other. */
  distance: number;

  /** Radians the contact normals may still turn. */
  angle: number;
}
