import type { AutoMovieArchetypeStartingBlock } from "../../models/sport/field/AutoMovieArchetypeStartingBlock";

/**
 * Each Polanik block's figures, metres and kilograms: the
 * steel PBS-01 "with an 85 x 7.5 cm centre bar and 19 x 11.5 cm footplates,
 * 7.7 kg"
 * (https://www.athleticsdirect.co.uk/product/polanik-competition-steel-starting-blocks);
 * the aluminium PBS15-02-W "with a 90.8 x 8 cm bar and 24.5 x 13 cm plates,
 * 5.4 kg"
 * (https://www.athleticsdirect.co.uk/product/polanik-competition-aluminium-starting-block).
 * A plate's larger figure is its height along the face, its smaller its width
 * across the foot.
 */
export const STARTING_BLOCK_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeStartingBlock.Model, "specimen">,
    Readonly<
      Record<"rail" | "railLength" | "plateWidth" | "plateHeight" | "mass", number>
    >
  >
> = {
  "PBS-01": {
    rail: 0.075,
    railLength: 0.85,
    plateWidth: 0.115,
    plateHeight: 0.19,
    mass: 7.7,
  },
  "PBS15-02-W": {
    rail: 0.08,
    railLength: 0.908,
    plateWidth: 0.13,
    plateHeight: 0.245,
    mass: 5.4,
  },
};
