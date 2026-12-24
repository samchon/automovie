import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

/** A distance between two links that no pair of solids gives. */
export type IRelationMeasure = Pick<AutoMoviePhysicsClearanceProof.IMeasured, "a" | "b" | "ballA" | "ballB" | "read">;
