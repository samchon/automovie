/** A prepared belt: the writer of all its shoes' travels at a belt displacement. */
export interface ITrackedBelt<Link extends string> {
  /**
   * Write every shoe's travels at a belt displacement.
   *
   * @param displacement The belt's signed travel, metres along its path.
   * @param travels The pose's travels, written in place.
   */
  write(displacement: number, travels: Partial<Record<Link, number>>): void;
}
