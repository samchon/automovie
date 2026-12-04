import type { IRotationGoal } from "./IRotationGoal";
import type { IDirectionGoal } from "./IDirectionGoal";

/**
 * One world orientation or nonzero direction target for an axial bar.
 */
export type Goal = IRotationGoal | IDirectionGoal;
