import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";
import { BOW_BRACE } from "../stage-prop-geometry/BOW_BRACE";
import { BOW_STRING } from "../stage-prop-geometry/BOW_STRING";

/** A hand bow's measures where its author gives none; the riser's is authored. */
export const HAND_BOW_BUILD: Readonly<
  Omit<AutoMovieArchetypeBow.IHandBow, "drawLength">
> = {
  riserColor: "#8a5a2b",
  limbColor: "#a8743f",
  nockColor: "#c9a227",
  stringColor: "#e8e1cf",
  brace: BOW_BRACE,
  riser: 1.1,
  string: BOW_STRING,
};
