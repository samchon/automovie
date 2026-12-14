/**
 * One particle of a prepared bend.
 */
export interface ISoftBodyDihedralFoldVertex {
  /**
   * Its particle index.
   */
  particle: number;

  /**
   * Its first coordinate's offset in the position buffer.
   */
  position: number;

  /**
   * Its first component's offset in the bend's gradient.
   */
  gradient: number;
}
