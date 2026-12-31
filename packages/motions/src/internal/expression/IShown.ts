import type { IAutoMovieStagingNumber } from "@automovie/interface";

/** Weights of channels from 0 to 1 by their ids, and degrees of joints by `joint.axis`. */
export type IShown<Value extends IAutoMovieStagingNumber = number> = Readonly<Record<string, Value>>;
