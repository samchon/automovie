import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingDurationReach } from "./IAutoMovieStagingDurationReach";

/** A wanted time, stated outright or by the distance that is covered in it. */
export type IAutoMovieStagingDuration = IAutoMovieStagingNumber | IAutoMovieStagingDurationReach;
