import type { IHumanFinger } from "./IHumanFinger";

/** The fingers of a hand, from the thumb outward, with the bones of each from the hand to the tip. */
export const HUMAN_FINGERS: readonly IHumanFinger[] = [
  {
    name: "Thumb",
    phalanges: ["Metacarpal", "Proximal", "Distal"],
    rolled: ["Proximal", "Distal"],
    spread: 1,
  },
  {
    name: "Index",
    phalanges: ["Proximal", "Intermediate", "Distal"],
    rolled: [],
    spread: 1,
  },
  {
    name: "Middle",
    phalanges: ["Proximal", "Intermediate", "Distal"],
    rolled: [],
    spread: 1,
  },
  {
    name: "Ring",
    phalanges: ["Proximal", "Intermediate", "Distal"],
    rolled: [],
    spread: -1,
  },
  {
    name: "Little",
    phalanges: ["Proximal", "Intermediate", "Distal"],
    rolled: [],
    spread: -1,
  },
];
