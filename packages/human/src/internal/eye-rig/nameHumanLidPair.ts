import type { HumanLidMotion } from "./HumanLidMotion";

/** Name of the shape that two motions need together. */
export function nameHumanLidPair([a, b]: readonly [HumanLidMotion, HumanLidMotion]): string {
  return `${a.name}_${b.name}`;
}
