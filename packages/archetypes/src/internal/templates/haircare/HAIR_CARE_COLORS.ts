import type { AutoMovieArchetypeHairCare } from "../../../templates/props/AutoMovieArchetypeHairCare";

export const HAIR_CARE_COLORS: Readonly<{
  paddle: Readonly<Record<AutoMovieArchetypeHairCare.PaddleColored, string>>;
  round: Readonly<Record<AutoMovieArchetypeHairCare.RoundColored, string>>;
  hairdryer: Readonly<Record<AutoMovieArchetypeHairCare.DryerColored, string>>;
}> = {
  paddle: { handle: "#5a2a3a", bristle: "#201c1a", head: "#5a2a3a", cushion: "#c9899b" },
  round: { handle: "#5a2a3a", bristle: "#201c1a", barrel: "#9a6b4a" },
  hairdryer: { body: "#2f3742", dark: "#15181d", switch: "#d8d8da" },
};
