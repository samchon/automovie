import type { IAutoMovieStagingPaceDamped } from "./IAutoMovieStagingPaceDamped";
import type { IAutoMovieStagingPaceEased } from "./IAutoMovieStagingPaceEased";
import type { IAutoMovieStagingPaceEven } from "./IAutoMovieStagingPaceEven";
import type { IAutoMovieStagingPaceFastest } from "./IAutoMovieStagingPaceFastest";
import type { IAutoMovieStagingPaceKeyed } from "./IAutoMovieStagingPaceKeyed";

/**
 * How time runs along a way that is already known in space.
 *
 * Every pace starts from the place and speed that are there, also after a cut
 * into another way. Limits of the rig bound every pace.
 */
export type IAutoMovieStagingPace =
  | IAutoMovieStagingPaceFastest
  | IAutoMovieStagingPaceEased
  | IAutoMovieStagingPaceEven
  | IAutoMovieStagingPaceKeyed
  | IAutoMovieStagingPaceDamped;
