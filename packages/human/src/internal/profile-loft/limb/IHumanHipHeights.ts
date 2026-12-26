/** Heights of the levels of the hip on one person, in millimetres over the scale of the joints. */
export interface IHumanHipHeights {
  /** The trunk ends here between the legs. */
  readonly crotch: number;
  /** The buttocks stand out farthest here. */
  readonly seat: number;
  /** Half-way from the seat to the waist, where the tape of the high hip is taken. */
  readonly highHip: number;
  /** The trunk is narrowest here. */
  readonly waist: number;
}
