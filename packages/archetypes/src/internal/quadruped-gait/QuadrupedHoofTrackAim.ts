import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";

/** Planar hoof target, orientation and supporting surface before the lift. */
export type QuadrupedHoofTrackAim = Pick<IQuadrupedRidePoseGoal, "x" | "z" | "orientation" | "surface">;
