import type { IHumanAction } from "../human-action/IHumanAction";

/** Whether a part of an action leads the mass centre of the body, which reads the masses of its segments. */
export function readsMass({ props, type }: IHumanAction.Part): boolean {
  if (type === "support") return props.balance !== "free" || props.keys?.some(({ balance }): boolean => balance === "static") === true;
  return type === "standUp" || type === "scoot";
}
