import type { IAutoMovieStagingAssumedBearing } from "./IAutoMovieStagingAssumedBearing";
import type { IAutoMovieStagingAssumedBeyond } from "./IAutoMovieStagingAssumedBeyond";
import type { IAutoMovieStagingAssumedOpen } from "./IAutoMovieStagingAssumedOpen";
import type { IAutoMovieStagingAssumedPlace } from "./IAutoMovieStagingAssumedPlace";
import type { IAutoMovieStagingAssumedShare } from "./IAutoMovieStagingAssumedShare";
import type { IAutoMovieStagingAssumedStart } from "./IAutoMovieStagingAssumedStart";
import type { IAutoMovieStagingAssumedUnsteady } from "./IAutoMovieStagingAssumedUnsteady";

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
  | IAutoMovieStagingAssumedBeyond
  | IAutoMovieStagingAssumedPlace
  | IAutoMovieStagingAssumedBearing
  | IAutoMovieStagingAssumedUnsteady;
