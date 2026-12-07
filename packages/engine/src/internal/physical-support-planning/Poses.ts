import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * Borrowed world transforms for one candidate.
 */
export type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;
