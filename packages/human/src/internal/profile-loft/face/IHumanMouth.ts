/** Closed lips of one person, in millimetres: left, up and forward. `side` is a share of the way from the midline to a corner. */
export interface IHumanMouth {
  /** Half the way between the corners. */
  readonly half: number;
  /** Height of the line in which the lips meet, without querying the depth of the face. */
  readonly middle: {
    (side: number): number;
    /** Encloses the entire curve from the midline to the corner, when known. */
    readonly range?: readonly [low: number, high: number];
  };
  /** Border of the red of a lip on the skin. */
  border(
    side: number,
    lip: "upper" | "lower",
  ): readonly [up: number, ahead: number];
  /** Millimetres from the red to a place on the skin, and none in it. */
  beside(left: number, height: number): number;
  /** Breadth of the skin round the red that belongs to the lips. They go under the skin of the head from `lap` on. */
  readonly breadth: number;
  readonly lap: number;
  /** Nearer to the red than this the skin of the head goes under the lips. Between both the two are one skin. */
  readonly under: number;
  /** Front of the line in which the lips meet. */
  contact(side: number): readonly [up: number, ahead: number];
  readonly slit: IHumanMouth.ISlit;
}

export namespace IHumanMouth {
  /** Slit between the lips from their front to the teeth. */
  export interface ISlit {
    /** Half its height where the lips are closed. */
    readonly cut: number;
    /** Where the closed lips begin to part and where they have, as shares of the way behind the contact. */
    readonly open: { readonly from: number; readonly to: number };
    /** How far forward it reaches: the front of the further lip. */
    front(side: number): number;
    /** How far it reaches behind the contact. */
    behind(side: number): number;
  }
}
