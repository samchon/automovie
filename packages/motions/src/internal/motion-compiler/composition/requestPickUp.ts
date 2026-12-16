import { gripWidth } from "../../grip/gripWidth";
import { planGrip } from "../../grip/planGrip";
import { preparePickUp } from "../../pickup/preparePickUp";

/** Resolve the native grasp dependencies without re-entering the public façade. */
export function requestPickUp(
  context: Parameters<typeof preparePickUp>[0],
): ReturnType<typeof preparePickUp> {
  return preparePickUp(context, gripWidth, planGrip);
}
