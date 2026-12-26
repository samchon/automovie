import type { IAutoMovieHumanDesign } from "@automovie/interface";

/** Whether a site has a length of its own on each side. */
export const HUMAN_DESIGN_SITES = {
  headHeight: false,
  faceHeight: false,
  faceWidth: false,
  eyeOpening: true,
  noseProjection: false,
  jawWidth: false,
  shoulderBreadth: false,
  pelvisBreadth: false,
  trunkLength: false,
  upperArmLength: true,
  forearmLength: true,
  inseam: true,
  midpatellaHeight: true,
  handLength: true,
  handBreadth: true,
  footLength: true,
  footBreadth: true,
} as const satisfies Record<IAutoMovieHumanDesign.Name, boolean>;
