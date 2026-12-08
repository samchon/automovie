import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

/**
 * The fingertip pulp: the fat pad of the palmar side of the distal phalanx,
 * from the distal interphalangeal crease to the apex, in the pad's own axis
 * (origin the middle of the pad on the palmar sector, along the bone, normal
 * the palmar normal of the skin there). `L` is the distal phalanx's length,
 * `W` the section's half width and `D` its palmar depth at the pad's middle.
 * It ends on the tip cap, which takes the pulp's height at its last rings
 * (G2). f1's tip sections show the palmar depth rising over the distal
 * phalanx (index 7.3 to 7.8 mm against the dorsal 3.8 to 2.0) while the
 * dorsal falls, which the span law's distal knots already carry; the pulp is
 * the extra a knot cannot, localised at the pad. The toes' pads take the same
 * mass (`AutoMovieHumanFootToeSpan`, `AutoMovieHumanFootToeLines`).
 */
export const HUMAN_HAND_WINDOW_PULP: IAutoMovieHumanHandWindow.IMass = {
  height: 0.12,
  length: 0.45,
  width: 0.85,
};
