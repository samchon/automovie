import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollowSupportFollow } from "./preparePhysicalDisturbanceFollowSupportFollow";

export function preparePhysicalDisturbanceFollow(
  prepared: Pick<AutoMovieEnginePhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">,
): AutoMovieEnginePhysicalDisturbanceFollow.IPreparedFollow {
  const { omega, support, reference } = prepared;
  return preparePhysicalDisturbanceFollowSupportFollow(support, omega)(
    reference,
  );
}
