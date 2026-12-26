import type { IAutoMovieStagingValue } from "@automovie/interface";

/** What shows at one moment, scaled by declared sums: weights of channels by their ids, and degrees of joints by `joint.axis`. */
export type IWorn = Readonly<Record<string, IAutoMovieStagingValue["value"]>>;
