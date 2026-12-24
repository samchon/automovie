import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { digitChains } from "./digitChains";

// Keep the authored presets of HumanHandShape (c86e551ac2^) on both
// channels. Neutral-0 now places the extended thumb in the palm plane.
export function handPreset(
  chain: ReturnType<typeof digitChains>,
  shape: IAutoMovieMotionHumanHand.Shape,
  curl = 0,
): Joints {
  const folded = shape === "fist" || shape === "point";
  const joints: Joints = {};
  const finger = shape === "relaxed" ? [35, 30, 20] : [0, 0, 0];
  const thumb = folded
    ? [0, 40, 50]
    : shape === "relaxed"
      ? [0, 25, 25]
      : [0, 0, 0];
  const curled = [85, 95, 90];
  for (const [name, segments] of Object.entries(chain)) {
    const angles = name === "thumb"
      ? thumb
      : folded && !(shape === "point" && name === "index")
        ? curled
        : finger;
    const extra = name === "thumb" ? 0 : curl;
    segments.forEach((bone, i) => {
      joints[bone] = [angles[i]! + extra, 0, 0];
    });
  }
  return joints;
}

type Joints = IAutoMovieMotionHumanPosture["joints"];
