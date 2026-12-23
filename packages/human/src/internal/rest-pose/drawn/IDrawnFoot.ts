/** Calipers of a drawn left foot, metres from its ankle. */
export interface IDrawnFoot {
  /** Height of the floor. */
  readonly floor: number;
  readonly heel: IDrawnFoot.ISpan;
  readonly ball: IDrawnFoot.ISpan;
}

export namespace IDrawnFoot {
  /** A width of the foot at one place of its length. */
  export interface ISpan {
    /** Forward of the ankle. */
    readonly station: number;

    /** Middle of the width, left of the ankle. */
    readonly middle: number;
    readonly breadth: number;
  }
}
