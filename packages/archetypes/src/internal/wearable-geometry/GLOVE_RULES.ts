import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { GLOVE_OBR_SOURCE } from "./GLOVE_OBR_SOURCE";

type Row = Readonly<
  Partial<
    Record<
      AutoMovieArchetypeGlove.Dimension,
      { readonly greatest: number; readonly source: string }
    >
  >
>;

const most = (
  inches: number,
  rule: string,
): { readonly greatest: number; readonly source: string } => ({
  greatest: inches * AutoMovieArchetypeUnits.INCH,
  source: `${GLOVE_OBR_SOURCE}, ${rule}`,
});

/** The greatest sizes the Official Baseball Rules allow, by kind. */
export const GLOVE_RULES: Readonly<Record<AutoMovieArchetypeGlove.Kind, Row>> = {
  fielder: {
    length: most(13, "3.06: a finger's tip to the heel not more than 13 in"),
    width: most(7.75, "3.06: across the fingers' base not more than 7 3/4 in"),
    middleLength: most(11.75, "Appendix 4 (K): the second finger 11 3/4 in"),
    ringLength: most(10.75, "Appendix 4 (L): the third finger 10 3/4 in"),
    littleLength: most(9, "Appendix 4 (M): the fourth finger 9 in"),
    thumbLength: most(7.75, "Appendix 4 (I): the thumb 7 3/4 in"),
    webTop: most(4.5, "3.06: the crotch not more than 4 1/2 in at the top"),
    webBottom: most(3.5, "Appendix 4 (D): the web's bottom opening 3 1/2 in"),
    webDepth: most(5.75, "3.06: the crotch not more than 5 3/4 in deep"),
  },
  catcher: {
    length: most(15.5, "3.04: top to bottom not more than 15 1/2 in"),
    webTop: most(
      6,
      "3.04: thumb and fingers not more than 6 in apart at the top",
    ),
    webBottom: most(4, "3.04: not more than 4 in apart at the crotch's base"),
    webDepth: most(6, "3.04: the web not more than 6 in from top to crotch"),
  },
};
