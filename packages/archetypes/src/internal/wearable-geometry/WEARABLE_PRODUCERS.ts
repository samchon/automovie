import { createCyclingHelmetArchetype } from "./createCyclingHelmetArchetype";
import { createHatArchetype } from "./createHatArchetype";
import { createSpectaclesArchetype } from "./createSpectaclesArchetype";
import { createWatchArchetype } from "./createWatchArchetype";

/** Maps each saved selector to its narrow named producer. */
export const WEARABLE_PRODUCERS: Readonly<{
  watch: typeof createWatchArchetype;
  hat: typeof createHatArchetype;
  spectacles: typeof createSpectaclesArchetype;
  helmet: typeof createCyclingHelmetArchetype;
}> = {
  watch: createWatchArchetype,
  hat: createHatArchetype,
  spectacles: createSpectaclesArchetype,
  helmet: createCyclingHelmetArchetype,
};
