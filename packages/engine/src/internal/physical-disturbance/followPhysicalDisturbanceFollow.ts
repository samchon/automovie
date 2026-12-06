import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollow } from "./preparePhysicalDisturbanceFollow";

export function followPhysicalDisturbanceFollow(input: AutoMovieEnginePhysicalDisturbanceFollow.IFollowInput): AutoMovieEnginePhysicalDisturbanceFollow.IFollowResult {
  return preparePhysicalDisturbanceFollow(input).follow(input);
}
