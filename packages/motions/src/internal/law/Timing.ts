import type { ITiming as IHumanPhysicsTiming } from "./human-physics/ITiming";

/**
 * The action clock's numeric extent.
 */
export type Timing = Pick<IHumanPhysicsTiming, "end">;
