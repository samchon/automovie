import { createBathtubArchetype } from "./createBathtubArchetype";
import { createShowerArchetype } from "./createShowerArchetype";
import { createToiletArchetype } from "./createToiletArchetype";
import { createWashbasinArchetype } from "./createWashbasinArchetype";

/** Each sanitary kind's fixed producer, which a saved recipe dispatches to. */
export const SANITARY_PRODUCERS: {
  readonly washbasin: typeof createWashbasinArchetype;
  readonly toilet: typeof createToiletArchetype;
  readonly bathtub: typeof createBathtubArchetype;
  readonly shower: typeof createShowerArchetype;
} = {
  washbasin: createWashbasinArchetype,
  toilet: createToiletArchetype,
  bathtub: createBathtubArchetype,
  shower: createShowerArchetype,
};
