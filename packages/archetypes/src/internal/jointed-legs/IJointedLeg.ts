/** One leg by the places of its joints. */
export interface IJointedLeg {
  /** The foot's id, such as `leftLeg1`. */
  id: string;

  /** The side of the body it stands on; `left` is `+X`. */
  side: "left" | "right";

  /** The joint that carries the body it hangs from; `null` for the root. */
  rides: string | null;

  /**
   * Its joints from the body to the foot, as shares of the size.
   *
   * @minItems 2
   */
  points: readonly IJointedLeg.Point[];
}
export namespace IJointedLeg {
  /** `X`, `Y` and `Z` in the model's frame. */
  export type Point = readonly [x: number, y: number, z: number];
}
