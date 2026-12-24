/** Where the drawn appearance departs from what was asked, or cannot be right. */
export interface IHumanAppearanceFinding {
  /** Field of the authored record, such as `hair.length`, or the part of the skin at fault. */
  readonly path: string;

  /** What is wrong, and what is drawn instead. */
  readonly reason: string;
}
