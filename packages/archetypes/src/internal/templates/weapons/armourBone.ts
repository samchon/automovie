import type { AutoMovieArchetypeArmour } from "../../../templates/weapons/AutoMovieArchetypeArmour";

/** Resolve the wearer bone name for an armour piece kind and optional side. */
export function armourBone(
  kind: AutoMovieArchetypeArmour.Kind,
  side: "left" | "right" = "left",
): string {
  if (kind === "openHelmet" || kind === "closedHelmet" || kind === "brimmedHelmet") return "head";
  if (kind === "cuirass" || kind === "mail") return "chest";
  const part = kind === "gauntlet" ? "Hand" : kind === "vambrace" ? "Forearm" : "Shin";
  return `${side}${part}`;
}
