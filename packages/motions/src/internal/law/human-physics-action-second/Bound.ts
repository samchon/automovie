import type { IBoundEvents as IHumanPhysicsActionSecondBoundEvents } from "./IBoundEvents";
import type { IBoundSecond as IHumanPhysicsActionSecondBoundSecond } from "./IBoundSecond";

/**
 * A resolved direct bound or a named occurrence to read from the clock.
 */
export type Bound = IHumanPhysicsActionSecondBoundSecond | IHumanPhysicsActionSecondBoundEvents;
