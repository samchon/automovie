import type { IAutoMovieRigMaterial } from "@automovie/interface";

/**
 * How the soft tissue of a palm gives way under a slowly pressed face.
 *
 * A flat round face of 3 mm was pressed into the base of the thumb of 15 adults of 21 to 29
 * years, with the wrist straight, at 0.2 Hz. The study states the mean stiffness over the first
 * 5 percent of the tissue and from 25 to 30 percent. Between them the mean of both is taken, and
 * the last one goes on to half of the tissue, as deep as the test went.
 *
 * ASSUMED: a tissue of 2.75 mm, the middle of the group of middle thickness, because the study
 * prints no mean. Every other place of the body is taken to be like the palm. A press as fast
 * as a fall meets two to three times the force.
 *
 * @reference Spartacus et al., "In vivo soft tissue compressive properties of the human hand",
 *   PLOS ONE 16(12), 2021, e0261008, table 1, both sexes at 0 degrees and 0.2 Hz.
 */
export const SKIN_PRESSED: IAutoMovieRigMaterial.IPressed = press(0.00275, [
  [0.05, 260],
  [0.25, 400],
  [0.3, 540],
]);

/**
 * Lay the rows of a test from its stiffness piece by piece.
 *
 * @param tissue Thickness of the tissue, metres.
 * @param pieces Where each piece ends, as a share of the tissue, and its stiffness, newtons per metre.
 */
function press(
  tissue: number,
  pieces: readonly (readonly [end: number, stiffness: number])[],
): IAutoMovieRigMaterial.IPressed {
  let force: number = 0;
  let before: number = 0;
  return {
    area: Math.PI * 0.0015 * 0.0015,
    rows: pieces.map(([end, stiffness]): IAutoMovieRigMaterial.IPressedRow => {
      force += stiffness * (end - before) * tissue;
      before = end;
      return { force, depth: end * tissue };
    }),
    greatest: 0.5 * tissue,
  };
}
