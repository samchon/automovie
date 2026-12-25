/**
 * Perceptual roughness of the surfaces that shine more than skin.
 *
 * ESTIMATE: the moist vermilion, between the sclera and dry skin.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the film of the
 *   cornea and the sclera, and the plate of a nail
 */
export const HUMAN_GLOSS_ROUGHNESS: Readonly<Record<"cornea" | "lip" | "nail" | "sclera", number>> =
  Object.freeze({ cornea: 0.015, lip: 0.42, nail: 0.32, sclera: 0.29 });
