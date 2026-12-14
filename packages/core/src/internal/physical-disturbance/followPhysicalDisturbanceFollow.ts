import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/AutoMovieCorePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollow } from "./preparePhysicalDisturbanceFollow";

export function followPhysicalDisturbanceFollow(input: AutoMovieCorePhysicalDisturbanceFollow.IFollowInput): AutoMovieCorePhysicalDisturbanceFollow.IFollowResult {
  return preparePhysicalDisturbanceFollow(input).follow(input);
}
