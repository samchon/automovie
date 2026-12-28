/** The place and the morph weights of a node of the file at one instant. */
export interface IPosedNode {
  readonly matrix?: ArrayLike<number>;
  translation?: ArrayLike<number>;
  rotation?: ArrayLike<number>;
  scale?: ArrayLike<number>;
  weights?: ArrayLike<number>;
}
