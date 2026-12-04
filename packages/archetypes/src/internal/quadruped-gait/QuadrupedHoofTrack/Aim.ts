import type { IGoal } from "../../quadruped-placement/QuadrupedRidePose";

export type Aim = Pick<IGoal, "x" | "z" | "orientation" | "surface">;
