import type { IGoal } from "../../quadruped-placement/QuadrupedRidePose";

/** Planar hoof target, orientation and supporting surface before the lift. */
export type Aim = Pick<IGoal, "x" | "z" | "orientation" | "surface">;
