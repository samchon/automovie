import { HUMAN_LEG_STRENGTH } from "./HUMAN_LEG_STRENGTH";

/** Whether one study measured the motion over angle and speed. */
export function isHumanLegMotion(
  name: string,
): name is keyof typeof HUMAN_LEG_STRENGTH {
  return Object.hasOwn(HUMAN_LEG_STRENGTH, name);
}
