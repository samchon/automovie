import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";

/**
 * Reference numbers for the provisional launch model (Kooi, On the Mechanics
 * of the Bow and Arrow, 1983,
 * https://www.bio.vu.nl/thb/users/kooi/thesis.pdf): straight-end KL q=0.407
 * and efficiency=0.765 at arrow mass0.02 kg (p.117; Table4.29,p.161), and
 * modern-recurve B1 q=0.426 (Table2.6,p.46). Native q=A/(F D), with D the
 * full grip-to-nock draw; the energy integral starts at brace H (Kooi1994,
 * Eq3, https://www.bio.vu.nl/thb/users/kooi/kooi94.pdf). This prototype
 * reuses those numbers as authored stroke factors A/(F X), X=D-H, without
 * converting or calibrating their normalization. That reinterpretation, the
 * power-law curve and the borrowed efficiency are provisional for these
 * assets; launchSpeed does not reproduce native q or a measured force-draw
 * curve.
 */
export const BOW_KOOI: Readonly<AutoMovieArchetypeBow.IKooi> = {
  straight: 0.407,
  recurve: 0.426,
  efficiency: 0.765,
  arrow: 0.02,
};
