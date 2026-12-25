/**
 * Greatest share by which the soft tissue of a person is pressed together.
 *
 * ASSUMED: half, as deep as the palms of the test were pressed. Every other place of the body
 * is taken to be like the palm, as `SKIN_PRESSED` takes it.
 *
 * @reference Spartacus et al., "In vivo soft tissue compressive properties of the human hand",
 *   PLOS ONE 16(12), 2021, e0261008: a palm pressed to half of its tissue
 */
export const HUMAN_TISSUE_SHARE: number = 0.5;
