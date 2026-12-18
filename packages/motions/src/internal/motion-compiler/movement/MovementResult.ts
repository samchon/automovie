import type { IAutoMovieResult } from "@automovie/interface";

import type { MovementError } from "./MovementError";

/** A prepared part of a movement, or its findings with whatever still plays. */
export type MovementResult<T> = IAutoMovieResult<T, MovementError, T | null>;
