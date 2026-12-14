import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/AutoMovieCorePhysicalDisturbanceFollow";

export type IPhysicalDisturbanceFollowState = Omit<AutoMovieCorePhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">;
