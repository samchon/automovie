import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";


/** A chain's phase reader. */
export type Reader = (phi: number) => IAutoMovieViewChain.IReading | null;
