import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { HumanLimbTape } from "./HumanLimbTape";

/** Girths of one person in millimetres. Only the skin of the head reads the head's own. */
export interface IHumanGirths extends Readonly<Pick<IAutoMovieHumanBodyMeasures, HumanLimbTape>> {
  readonly headCircumference?: number;
}
