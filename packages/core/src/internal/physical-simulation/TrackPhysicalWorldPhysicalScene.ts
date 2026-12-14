import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * The scene bodies' poses by body and bone.
 */
export type TrackPhysicalWorldPhysicalScene = Record<string, Record<string, IAutoMovieRigidTransform>>;
