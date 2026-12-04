import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * Segment frames borrowed for one standing transfer.
 */
export type Poses = Readonly<Record<string, IAutoMovieRigidTransform>>;
