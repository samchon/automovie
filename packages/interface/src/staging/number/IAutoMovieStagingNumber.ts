import type { IAutoMovieNumberDrawn } from "./IAutoMovieNumberDrawn";
import type { IAutoMovieNumberLength } from "./IAutoMovieNumberLength";
import type { IAutoMovieNumberPendulum } from "./IAutoMovieNumberPendulum";
import type { IAutoMovieNumberRange } from "./IAutoMovieNumberRange";
import type { IAutoMovieNumberShared } from "./IAutoMovieNumberShared";
import type { IAutoMovieNumberSum } from "./IAutoMovieNumberSum";
import type { IAutoMovieNumberTable } from "./IAutoMovieNumberTable";

/**
 * A number that is stated outright or by what it depends on.
 *
 * It is turned into a plain number once, when the staging is read, before any
 * time or pose is known. So one staging fits rigs of other sizes, and nothing is
 * computed again for it later. The set of forms is open to change until the
 * plans that are built on it have been compared.
 */
export type IAutoMovieStagingNumber =
  | number
  | IAutoMovieNumberShared
  | IAutoMovieNumberSum<IAutoMovieStagingNumber>
  | IAutoMovieNumberRange
  | IAutoMovieNumberLength
  | IAutoMovieNumberPendulum
  | IAutoMovieNumberTable
  | IAutoMovieNumberDrawn;
