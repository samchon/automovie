import type { IHumanAction } from "../human-action/IHumanAction";

/** Whether a part of an action leads the mass centre of the body, which reads the masses of its segments. */
export function readsMass(part: IHumanAction.Part): boolean {
  if (part.type === "support")
    return part.props.balance !== "free" || part.props.keys?.some(({ balance }): boolean => balance === "static") === true;
  return part.type === "standUp" || part.type === "scoot" || part.type === "custodyPush" ||
    part.type === "lieDown" || part.type === "crawl" || part.type === "crawlDown";
}
