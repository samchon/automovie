import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingCurve } from "./IAutoMovieStagingCurve";

/** A number that is fixed, or that changes over time as a curve. */
export type IAutoMovieStagingScalar = IAutoMovieStagingNumber | IAutoMovieStagingCurve;
