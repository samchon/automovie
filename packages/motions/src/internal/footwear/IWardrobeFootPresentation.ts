/**
 * The knee flexion and hip side angle the foot wears the footwear at.
 */
export interface IWardrobeFootPresentation {
  /**
   * The knee's flexion, degrees.
   */
  knee: number;

  /**
   * The hip's abduction, degrees.
   */
  abduction: number;

  /**
   * The spine's lean: the least that brings the working shoulder within the
   * preferred reach of the grip (`"preferred"`), or its range (`"range"`).
   */
  lean: "auto" | "preferred" | "range";

  /** Try the seated leg lift when a fixed hand attachment cannot use the floor. */
  raised?: boolean;
}
