import type { IAutoMovieRigidTransform } from "@automovie/interface";

/**
 * Segment frames borrowed for one standing transfer.
 */
export type HumanPhysicalSolePoses = Readonly<Record<string, IAutoMovieRigidTransform>>;
