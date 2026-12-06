import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";

export type IPhysicalDisturbanceFollowState = Omit<AutoMovieEnginePhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">;
