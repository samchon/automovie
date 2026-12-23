import type { IAutoMovieStagingAssumedBent } from "./IAutoMovieStagingAssumedBent";
import type { IAutoMovieStagingAssumedOpen } from "./IAutoMovieStagingAssumedOpen";
import type { IAutoMovieStagingAssumedShare } from "./IAutoMovieStagingAssumedShare";
import type { IAutoMovieStagingAssumedStart } from "./IAutoMovieStagingAssumedStart";

/**
 * Something that the author left open and the compiler had to decide, although
 * nothing that was measured decides it.
 *
 * It is a warning. No outcome depends on it and nothing fails because of it.
 */
export type IAutoMovieStagingAssumed =
  | IAutoMovieStagingAssumedOpen
  | IAutoMovieStagingAssumedStart
  | IAutoMovieStagingAssumedShare
  | IAutoMovieStagingAssumedBent;
