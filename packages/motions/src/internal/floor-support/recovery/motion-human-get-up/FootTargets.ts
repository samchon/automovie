import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IFootTarget } from "./IFootTarget";

/**
 * The new supports established before the symmetric crouch.
 */
export type FootTargets = Partial<Record<AutoMovieHumanSide, IFootTarget>>;
