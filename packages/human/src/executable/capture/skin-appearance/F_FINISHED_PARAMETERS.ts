import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "../../F_AVERAGE_PARAMETERS";
import { HUMAN_DRESSED_PIGMENTATION } from "../underwear/HUMAN_DRESSED_PIGMENTATION";

/**
 * An authored finish for a capture subject: the baked skin and eyes, the hair,
 * the brows and the lashes that the bare subject lacks, in every pose. The body
 * is the subject's own.
 * ESTIMATE: every appearance value. None describes a real person.
 */
export const F_FINISHED_PARAMETERS: IAutoMovieHumanParameters = {
  ...F_AVERAGE_PARAMETERS,
  // Brown hair goes with brown eyes. The skin is lightly pigmented. Its colour is
  // drawn without the reflection of its surface, which the light adds.
  pigmentation: { ...HUMAN_DRESSED_PIGMENTATION, melanin: 0.024, haemoglobin: 0.006, iris: "brown" },
  appearance: {
    // A young adult has only the lines that every skin has.
    // Oil that gives every region of the face about four fifths of its measured mean gloss.
    // Skin of one even colour reads as a doll's, so blood, pores, a few moles and faint
    // freckles stand out as on most adults.
    skin: {
      oiliness: 0.65, wrinkles: 0, flush: 0.65, pores: 0.7,
      marks: { mole: { amount: 0.06, sizeMm: 3 }, freckle: { amount: 0.05, contrast: 0.3 } },
    },
    hair: { style: "bob", color: "brown", length: 200, curl: "I", hairline: "round" },
    browPair: { left: { color: "brown" }, right: { color: "brown" } },
    // The upper lash of the source of `HUMAN_LASH_LAW`, one shade darker than
    // the hair.
    lashPair: {
      left: { color: "darkBrown", length: 8.15 },
      right: { color: "darkBrown", length: 8.15 },
    },
    underwear: { bottom: "briefs", top: "bra", color: "#808080" },
  },
};
