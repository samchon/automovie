import type { IAutoMovieViewChain } from "@automovie/interface";

/*
 * A chain's phase reader.
 */
export type Reader = (phi: number) => IAutoMovieViewChain.IReading | null;
