import type { IAutoMovieStagingAdditionDecay } from "./IAutoMovieStagingAdditionDecay";
import type { IAutoMovieStagingAdditionKeys } from "./IAutoMovieStagingAdditionKeys";
import type { IAutoMovieStagingAdditionLag } from "./IAutoMovieStagingAdditionLag";
import type { IAutoMovieStagingAdditionNoise } from "./IAutoMovieStagingAdditionNoise";
import type { IAutoMovieStagingAdditionWave } from "./IAutoMovieStagingAdditionWave";

/** The function of an addition, without a unit. */
export type IAutoMovieStagingAdditionLaw =
  | IAutoMovieStagingAdditionWave
  | IAutoMovieStagingAdditionNoise
  | IAutoMovieStagingAdditionKeys
  | IAutoMovieStagingAdditionDecay
  | IAutoMovieStagingAdditionLag;
