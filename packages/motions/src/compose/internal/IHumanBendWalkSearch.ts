import type { IAutoMovieSwivelNear } from "@automovie/interface";

import type { IHumanBendSearchContinued } from "./IHumanBendSearchContinued";

/*
 * A request's prepared search (`humanBendSearchContinued`).
 */
export type IHumanBendWalkSearch = (near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string;
