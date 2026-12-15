import type { AutoMovieCorePhysicalDisturbanceFollow } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceFollow";
import { preparePhysicalDisturbanceFollowSupportFollow } from "./preparePhysicalDisturbanceFollowSupportFollow";

export function preparePhysicalDisturbanceFollow(
  prepared: Pick<AutoMovieCorePhysicalDisturbanceFollow.IFollowInput, "reference" | "support" | "omega">,
): AutoMovieCorePhysicalDisturbanceFollow.IPreparedFollow {
  const { omega, support, reference } = prepared;
  return preparePhysicalDisturbanceFollowSupportFollow(support, omega)(
    reference,
  );
}
