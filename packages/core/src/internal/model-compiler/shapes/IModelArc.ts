/** Equal steps over a part of a circle. */
export interface IModelArc {
  /** The angle of each corner, radians; a whole circle does not repeat the first. */
  readonly angles: readonly number[];

  /** The signed step, radians. */
  readonly step: number;

  /** Whether the last corner is the first again. */
  readonly full: boolean;
}
