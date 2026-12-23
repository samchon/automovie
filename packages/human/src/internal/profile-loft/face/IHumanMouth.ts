/** Closed lips of one person, in millimetres: left, up and forward. `side` is a share of the way from the midline to a corner. */
export interface IHumanMouth {
  /** Half the way between the corners. */
  readonly half: number;
  /** Border of the red of a lip on the skin. */
  border(side: number, lip: "upper" | "lower"): readonly [up: number, ahead: number];
  /** Millimetres from the red to a place on the skin, and none in it. */
  beside(left: number, height: number): number;
  /** Breadth of the skin round the red that belongs to the lips. They go under the skin of the head from `lap` on. */
  readonly breadth: number;
  readonly lap: number;
  /** Front of the line in which the lips meet. */
  contact(side: number): readonly [up: number, ahead: number];
}
