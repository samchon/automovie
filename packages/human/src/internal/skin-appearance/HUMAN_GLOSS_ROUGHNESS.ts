/**
 * Perceptual roughness of the surfaces that shine more than skin.
 *
 * ESTIMATE: the moist vermilion, between the sclera and dry skin.
 *
 * @reference HumanGenProc crates/body-render/src/pages/ocular.rs and
 *   crates/body-render/src/body.wgsl at 63a1591e (MIT): the first gives the film of the
 *   cornea and the sclera, the second the plate of a nail; https://github.com/SamG-Coder/HumanGenProc
 */
export const HUMAN_GLOSS_ROUGHNESS: Readonly<Record<"cornea" | "lip" | "nail" | "sclera", number>> =
  Object.freeze({ cornea: 0.055, lip: 0.42, nail: 0.32, sclera: 0.29 });
