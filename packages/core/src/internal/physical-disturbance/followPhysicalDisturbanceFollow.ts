import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollow } from "./preparePhysicalDisturbanceFollow";

export function followPhysicalDisturbanceFollow(
  input: AutoMovieCorePhysicalDisturbanceFollow.IFollowInput,
): AutoMovieCorePhysicalDisturbanceFollow.IFollowResult {
  return preparePhysicalDisturbanceFollow(input).follow(input);
}
