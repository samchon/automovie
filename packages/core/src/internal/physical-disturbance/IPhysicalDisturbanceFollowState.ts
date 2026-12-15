import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";

export type IPhysicalDisturbanceFollowState = Omit<AutoMovieCorePhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">;
