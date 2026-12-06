import type { IStaggerDorsalPlant } from "./IStaggerDorsalPlant";
import type { IStaggerDorsalSwing } from "./IStaggerDorsalSwing";

/** A stagger's foot at a sample, either planted or in swing. */
export type IStaggerDorsalFoot = IStaggerDorsalPlant | IStaggerDorsalSwing;
