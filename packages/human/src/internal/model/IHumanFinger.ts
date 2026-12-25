/** One finger of a hand, the same on both sides. */
export interface IHumanFinger {
  readonly name: "Thumb" | "Index" | "Middle" | "Ring" | "Little";
  readonly phalanges: readonly IHumanFinger.Phalanx[];
  /** Bones that turn with the back of the thumb and not with the back of the hand. */
  readonly rolled: readonly IHumanFinger.Phalanx[];
  /** Way of a positive spread: 1 toward the thumb, -1 away from it. */
  readonly spread: 1 | -1;
}
export namespace IHumanFinger {
  /** A bone of a finger, counted from the hand. */
  export type Phalanx = "Metacarpal" | "Proximal" | "Intermediate" | "Distal";
}
