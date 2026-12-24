/**
 * Numbers of the links and coordinates of one body in the text of a problem, by their numbers
 * in the rig. They count only what is read, in the order of the images, so they tell nothing
 * of names and nothing of the side.
 */
export interface IProblemNames {
  /** Place of the body among the bodies of the problem. */
  readonly place: number;

  /** By the number of each link that is read. */
  readonly links: ReadonlyMap<number, number>;

  /** By the number of each coordinate that is read. */
  readonly coordinates: ReadonlyMap<number, number>;
}
