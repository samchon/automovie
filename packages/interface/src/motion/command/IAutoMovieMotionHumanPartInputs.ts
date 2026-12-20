/**
 * Every operation an occurrence supplies for one place in the part order.
 *
 * Use it where the parameters decide which operations an action has, such as an
 * optional second hand or a gaze given by the author. An empty list adds no
 * part.
 *
 * The place takes one slot however many operations it holds. A later `over` or
 * `requires` on that slot means all of them.
 *
 * @example
 *   // The scene chooses whether the free hand steadies the prop.
 *   const parts = [
 *     { type: "input", operation: "gripOn", index: 0, as: "grip" },
 *     { type: "inputs", index: 0, over: ["base", "grip"] },
 *   ];
 */
export interface IAutoMovieMotionHumanPartInputs {
  /** Obtain the operations from the binding. */
  readonly type: "inputs";

  /**
   * Zero-based position in the binding's `groups`. The group can mix operation
   * types, and its order is the order the operations write in.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /**
   * Earlier part slots to layer beneath each of the operations. Omission keeps
   * the action's own context.
   */
  readonly over?: readonly string[];

  /**
   * Whether each operation also lies over the ones before it in the group, as
   * each flight of a bout leaves from the landing before it. The operations are
   * independent of each other when absent.
   */
  readonly chained?: boolean;
}
