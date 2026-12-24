/**
 * Length in metres below which a stored shift of a skin vertex is dropped: a hundredth of a
 * millimetre, a tenth of the thinnest layer of the skin and far less than a pixel of a close-up.
 *
 * Source: MakeHuman community, MPFB2 `d9648f3`, `SIGNIFICANT_SHIFT_MINIMUM` of
 * `src/mpfb/services/faceservice.py`, 0.0001 of its units of a decimetre.
 */
export const HUMAN_LEAST_SHIFT: number = 1e-5;
