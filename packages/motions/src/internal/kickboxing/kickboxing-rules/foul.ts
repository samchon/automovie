import type { IFoulP } from "./IFoulP";
import type { IFoulP2 } from "./IFoulP2";
import { FOUL_REGIONS as KICKBOXING_RULES_FOUL_REGIONS } from "./FOUL_REGIONS";
import { LEG_REGIONS as KICKBOXING_RULES_LEG_REGIONS } from "./LEG_REGIONS";

/**
 * Why a strike's parameters are a foul, or null when they are legal.
 * Parameter capability: The action's name.
 * Parameter params: Its parameters.
 * Returns: The reason, or null.
 */
export function foul(capability: string, params: object): string | null {
  if (
    capability !== "punch" &&
    capability !== "kick" &&
    capability !== "knee"
  )
    return null;
  const p: IFoulP = params as IFoulP2;
  if (p.at?.kind !== "person") return null;
  if (KICKBOXING_RULES_FOUL_REGIONS.includes(p.at.region))
    return `a strike at the ${p.at.region} is a foul`;
  if (
    capability === "kick" &&
    p.technique === "push" &&
    KICKBOXING_RULES_LEG_REGIONS.includes(p.at.region)
  )
    return `a linear kick at the ${p.at.region} is a foul`;
  return null;
}
