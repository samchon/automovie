import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "../../F_AVERAGE_PARAMETERS";
import { HUMAN_DRESSED_LASH_PAIR } from "../underwear/HUMAN_DRESSED_LASH_PAIR";
import { HUMAN_DRESSED_PIGMENTATION } from "../underwear/HUMAN_DRESSED_PIGMENTATION";

/**
 * The average woman with an authored finish, for the `f-finished` capture
 * subject. She wears the baked skin and eyes, the hair, the brows and the
 * lashes that `f-average` lacks, in every pose.
 * ESTIMATE: every appearance value. None describes a real person.
 */
export const F_FINISHED_PARAMETERS: IAutoMovieHumanParameters = {
  ...F_AVERAGE_PARAMETERS,
  // Brown hair goes with brown eyes. The skin is the middle of the lightly
  // pigmented range with enough blood to look alive.
  pigmentation: { ...HUMAN_DRESSED_PIGMENTATION, melanin: 0.035, haemoglobin: 0.02, iris: "brown" },
  appearance: {
    // A young adult has only the lines that every skin has.
    skin: { oiliness: 0.4, wrinkles: 0 },
    hair: { style: "bob", color: "brown", length: 200, curl: "I", hairline: "round" },
    browPair: { left: { color: "brown" }, right: { color: "brown" } },
    lashPair: HUMAN_DRESSED_LASH_PAIR,
    underwear: { bottom: "briefs", top: "bra", color: "#808080" },
  },
};
