import { createCrowdBarrierArchetype } from "../street-fixtures/createCrowdBarrierArchetype";
import { createJerseyBarrierArchetype } from "../street-fixtures/createJerseyBarrierArchetype";
import { createCrosstieArchetype } from "./createCrosstieArchetype";
import { createRopeStanchionsArchetype } from "./createRopeStanchionsArchetype";
import { createSandbagArchetype } from "./createSandbagArchetype";

/** Each obstacle kind's fixed producer, which a saved recipe dispatches to. */
export const OBSTACLE_PRODUCERS: {
  readonly crosstie: typeof createCrosstieArchetype;
  readonly sandbag: typeof createSandbagArchetype;
  readonly jerseyBarrier: typeof createJerseyBarrierArchetype;
  readonly crowdBarrier: typeof createCrowdBarrierArchetype;
  readonly ropeAndPosts: typeof createRopeStanchionsArchetype;
} = {
  crosstie: createCrosstieArchetype,
  sandbag: createSandbagArchetype,
  jerseyBarrier: createJerseyBarrierArchetype,
  crowdBarrier: createCrowdBarrierArchetype,
  ropeAndPosts: createRopeStanchionsArchetype,
};
