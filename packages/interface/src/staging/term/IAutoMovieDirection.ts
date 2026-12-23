import type { IAutoMovieDirectionBounded } from "./IAutoMovieDirectionBounded";
import type { IAutoMovieDirectionHeld } from "./IAutoMovieDirectionHeld";
import type { IAutoMovieDirectionKept } from "./IAutoMovieDirectionKept";
import type { IAutoMovieDirectionOpen } from "./IAutoMovieDirectionOpen";
import type { IAutoMovieDirectionRested } from "./IAutoMovieDirectionRested";

/** One direction between two frames: held, bounded or open. */
export type IAutoMovieDirection =
  | IAutoMovieDirectionHeld
  | IAutoMovieDirectionKept
  | IAutoMovieDirectionRested
  | IAutoMovieDirectionBounded
  | IAutoMovieDirectionOpen;
