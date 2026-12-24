/**
 * Perceptual roughness of the surfaces that shine more than skin.
 *
 * The cornea's tear film and the sclera are `ocular.rs`'s, and the nail plate is
 * `body.wgsl`'s, of HumanGenProc's `crates/body-render/src`
 * (SamG-Coder/HumanGenProc@63a1591eea, MIT, Copyright (c) 2026 SamG-Coder and
 * contributors). ESTIMATE: the moist vermilion, between the sclera and dry skin.
 */
export const HUMAN_GLOSS_ROUGHNESS: Readonly<Record<"cornea" | "lip" | "nail" | "sclera", number>> =
  Object.freeze({ cornea: 0.055, lip: 0.42, nail: 0.32, sclera: 0.29 });
