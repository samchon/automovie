/** Authored declaration independent of whether an iteration was reached. */
export interface IMotionDeclaration {
  /** @minimum 0 */
  readonly root: number;
  /** Child ordinals from the template root to the declaration. */
  readonly path: readonly number[];
}
