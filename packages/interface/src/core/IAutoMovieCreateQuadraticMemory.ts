import type { IAutoMovieQuadraticHeap } from "./IAutoMovieQuadraticHeap";

/** Storage of the quadratic solver's typed-array workspace. */
export namespace IAutoMovieCreateQuadraticMemory {
  /**
   * The workspace of one solve: fresh zeroed storage, without factors or values
   * from prior solves.
   */
  export interface IResult {
    /** The storage, whose bytes were aligned upward to eight. */
    heap: IAutoMovieQuadraticHeap;

    /** The byte address the storage starts at. */
    address: number;
  }
}
