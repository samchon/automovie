import type { IAutoMovieStagingChangeLock } from "./IAutoMovieStagingChangeLock";
import type { IAutoMovieStagingChangeReplace } from "./IAutoMovieStagingChangeReplace";

/** A change of what exists or of what a body can do. */
export type IAutoMovieStagingChange =
  | IAutoMovieStagingChangeReplace
  | IAutoMovieStagingChangeLock;
