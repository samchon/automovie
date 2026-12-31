import type { IAutoMovieStagingChangeCut } from "./IAutoMovieStagingChangeCut";
import type { IAutoMovieStagingChangeLock } from "./IAutoMovieStagingChangeLock";
import type { IAutoMovieStagingChangeRelease } from "./IAutoMovieStagingChangeRelease";
import type { IAutoMovieStagingChangeReplace } from "./IAutoMovieStagingChangeReplace";
import type { IAutoMovieStagingChangeSet } from "./IAutoMovieStagingChangeSet";
import type { IAutoMovieStagingChangeShape } from "./IAutoMovieStagingChangeShape";

/** A change of what exists or of what a body can do. */
export type IAutoMovieStagingChange =
  | IAutoMovieStagingChangeReplace
  | IAutoMovieStagingChangeLock
  | IAutoMovieStagingChangeCut
  | IAutoMovieStagingChangeShape
  | IAutoMovieStagingChangeRelease
  | IAutoMovieStagingChangeSet;
