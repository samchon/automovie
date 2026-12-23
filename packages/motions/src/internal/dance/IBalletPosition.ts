/** Where the ball of each foot stands in a ballet position, in foot lengths from between the heels, and its turnout. */
export interface IBalletPosition {
  /** The supporting foot, the left one of a figure done on the right. */
  readonly support: { readonly out: number; readonly ahead: number; readonly turnout: number };

  /** The working foot. */
  readonly working: { readonly out: number; readonly ahead: number; readonly turnout: number };
}
