/** Middle line of one brow on one face. */
export interface IHumanBrowLine {
  /** Distance from the midline and height of each station, metres, the nose end first. */
  readonly stations: readonly (readonly [lateral: number, height: number])[];

  /** Depth of the eye's rotation centre, metres. */
  readonly front: number;

  /** Whether the line misses the place over the eye that a brow can have. */
  readonly strays: boolean;
}
