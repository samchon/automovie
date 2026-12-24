import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";

/** The faces on which a law of the mouth is tested: of three sizes, and of either sex. */
export const HUMAN_TEST_FACES: Readonly<
  Record<"small" | "middle" | "large", ReturnType<typeof createHumanSkinTubeFace>>
> = {
  small: createHumanSkinTubeFace(0.8, 1),
  middle: createHumanSkinTubeFace(),
  large: createHumanSkinTubeFace(1.15, -1),
};
