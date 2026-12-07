import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IHeeled } from "./IHeeled";

/**
 * Both heels' placements and toe bends at an authored posture.
 */
export type FeetRaised = Readonly<Record<AutoMovieHumanSide, IHeeled>>;
