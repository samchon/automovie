import type { IAutoMovieHumanHeadCorrections } from "@automovie/interface";

/**
 * No correction: the original definitions' neutral legacy record.
 *
 * @evidence contracts/common.md#principled-implementation Identity entries preserve the generating input at the retired correction boundary.
 * @evidence contracts/common.md#clear-and-simple-design One record supplies layout's explicit default.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts This is neither a person fit nor new output calibration.
 * @evidence contracts/common.md#meaningful-documentation Names its neutral and legacy role.
 * @evidenceExclude contracts/performance.md#efficient-algorithms Constant data evaluates no algorithm.
 * @evidence contracts/performance.md#reuse-equivalent-work Layout calls borrow this immutable policy record.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Module retention is a fixed numeric record.
 */
export const HUMAN_HEAD_LANDMARKS_NONE: IAutoMovieHumanHeadCorrections = {
  nasion: 0,
  subnasale: 0,
  lead: 1,
  zygion: 0,
  gonion: 0,
  menton: 0,
  tape: 0,
  occiput: 0,
  ala: 0,
};
