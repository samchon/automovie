/** The pose that a morph target is shaded in. */
export interface IMorphTargetPose {
  /** Write the posed place of a vertex, its shift included. */
  at: (vertex: number, out: number[]) => void;

  /** Write a direction of the posed surface at a vertex as it was at rest. */
  back: (vertex: number, normal: readonly number[], out: number[]) => void;
}
