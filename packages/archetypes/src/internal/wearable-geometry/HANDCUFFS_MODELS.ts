import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

/**
 * Peerless lists a 5.5 inch separation only for the eight-link version.
 * Use its 298 g metric entry, consistent with the 10.5 oz retailer figure.
 * The maker also prints 11 oz alongside 298 g.
 *
 * @see https://www.peerless.net/product-reader/m700c
 * @see https://www.peerless.net/product-reader/model-700c-6x-chain-link-handcuff-with-extra-links
 * @see https://www.opticsplanet.com/peerless-handcuff-700c-6x-extended-chainlink-security-handcuff.html
 */
export const HANDCUFFS_MODELS = {
  "700C": { maximumLength: 0.227, mass: 0.283 },
  "700C-6X": {
    maximumLength: 0.318,
    chain: 5.5 * AutoMovieArchetypeUnits.INCH,
    mass: 0.298,
  },
} as const;
