import type { HumanLidMotion } from "./HumanLidMotion";

/** Name of the shape that several motions need together. */
export function nameHumanLidGroup(group: readonly HumanLidMotion[]): string {
  return group.map(({ name }): string => name).join("_");
}
