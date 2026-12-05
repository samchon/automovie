import type { IConstructionLoopPoint } from "./IConstructionLoopPoint";

/** A band's loop read by the band's clock. */
export type Loop = (clock: number) => IConstructionLoopPoint;
