/** Rings of skin at which the turns of the limbs end. */
export interface IHumanSkinRings {
  /** The first bone of each limb. What hangs on it is the limb, and every other bone is the trunk. */
  readonly limbs: readonly string[];

  /** A bone of the limb, or of the trunk, whose bones alone move a vertex, by vertex. */
  readonly bones: ReadonlyMap<number, string>;
}
