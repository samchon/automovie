import type { IAutoMovieDirection } from "@automovie/interface";

import { HUMAN_CAPTURE_SEATED_FLEXION } from "./HUMAN_CAPTURE_SEATED_FLEXION";
import type { IHumanCaptureTouch } from "./IHumanCaptureTouch";

const OPEN: IAutoMovieDirection = { type: "open" };

/** A region is round under the disc that marks it, so a palm lies on it with a tilt. The degrees are chosen. */
const TILTED: IAutoMovieDirection = { type: "bounded", least: -30, most: 30 };

/** The contacts that the pictures of a person show, each on the right side where it has one. */
export const HUMAN_CAPTURE_TOUCHES = {
  /** The right palm on the left side of the chest, the fingers wherever the arm brings them. */
  "arm-across-chest": {
    on: "leftChest", by: "rightPalm", from: [],
    hold: { turnX: TILTED, turnY: OPEN, turnZ: TILTED },
  },

  /** The right palm on the cheek beside it, the fingers up to the temple. */
  "hand-on-cheek": {
    on: "rightCheek", by: "rightPalm", from: [],
    hold: { turnX: TILTED, turnY: TILTED, turnZ: TILTED },
  },

  /** Both thighs side by side on a seat, with hanging shins. They touch wherever they meet along each other. */
  "seated-thighs-together": {
    on: "leftThighInner", by: "rightThighInner",
    from: ["leftUpperLeg", "leftLowerLeg", "rightUpperLeg", "rightLowerLeg"].map((of) => ({ of, axis: "flexion", value: HUMAN_CAPTURE_SEATED_FLEXION })),
    hold: { x: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN },
  },
} as const satisfies Readonly<Record<string, IHumanCaptureTouch>>;
