import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";

export function strikingPart(
  { effector, hand }: Extract<IHumanAction.Part, { type: "custodyStrike" }>["props"],
  { effector: bound, bone, side }: NonNullable<IStrikeLocator["point"]>,
): Reader.IContact["part"] | null {
  if (effector.type === "held") {
    if (bound.type !== "held" || hand !== side || bone !== `${side}Hand` ||
        effector.prop !== bound.prop || effector.site !== bound.site || effector.along !== bound.along ||
        effector.axis?.from !== bound.axis?.from || effector.axis?.to !== bound.axis?.to ||
        effector.axis?.edge !== bound.axis?.edge) return null;
    return side === "left" ? "leftHand" : "rightHand";
  }
  if (hand !== undefined) return null;
  if (effector.type === "foot" && bound.type === "foot" && side === effector.side &&
      side === bound.side && bone === `${side}Foot` && (effector.point ?? "sole") === (bound.point ?? "sole"))
    return side === "left" ? "leftFoot" : "rightFoot";
  if (effector.type === "hand" && bound.type === "hand" && side === effector.side &&
      side === bound.side && bone === `${side}Hand` && (effector.surface ?? "palm") === (bound.surface ?? "palm"))
    return side === "left" ? "leftHand" : "rightHand";
  if (effector.type === "head" && bound.type === "head" && bone === "head" &&
      (effector.point ?? "forehead") === (bound.point ?? "forehead")) return "head";
  return null;
}
