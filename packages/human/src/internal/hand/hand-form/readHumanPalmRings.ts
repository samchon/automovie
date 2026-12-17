import type { HumanPalmRingReader } from "./HumanPalmRingReader";
import { prepareHumanPalmRings } from "./prepareHumanPalmRings";

/** The fixed hand law owns one contour reader for all its constructions. */
export const readHumanPalmRings: HumanPalmRingReader = prepareHumanPalmRings();
