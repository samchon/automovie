import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { IHumanBendSearchContinued } from "./IHumanBendSearchContinued";

/** A prepared elbow search that accepts a nearby swivel seed. */
export type IHumanBendWalkSearch = (near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string;
