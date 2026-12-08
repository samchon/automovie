import { ENVELOPE_FACADE_LIMIT } from "../internal/built-environment-limits/ENVELOPE_FACADE_LIMIT";

/**
 * The vertical component above which an envelope face stops being a facade.
 *
 * `Math.SQRT1_2` is the sine of forty-five degrees, so a face tilted past that
 * is more horizontal than vertical.
 */
export const AutoMovieEngineEnvelopeFacadeLimit: number = ENVELOPE_FACADE_LIMIT;
