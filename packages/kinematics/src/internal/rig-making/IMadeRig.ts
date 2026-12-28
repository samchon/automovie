import type { IAutoMovieRig } from "@automovie/interface";

/**
 * A rig without the place in a file from which it is asked.
 *
 * One rig serves everyone who names its declaration, so it holds no place of theirs.
 */
export type IMadeRig = Omit<IAutoMovieRig, "location">;
