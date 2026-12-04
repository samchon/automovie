import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadTapeSource,
  IAutoMovieHumanHeadTapeStation,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import * as implementation from "../internal/head/humanHeadTapeStation";

/** Call-owned exact-station numeric preparation for actual head-tape queries. */
export namespace AutoMovieHumanHeadTapeStation {
  /**
   * Own the actual scalar values once; numeric conics remain a lazy explicit
   * point/phase operation after the original axis callback. Available frames
   * and every physical2 requirement stay with their real consumers.
   */
  export function prepare(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    station: number,
  ): IAutoMovieHumanHeadTapeStation.IPrepared {
    return implementation.prepare(reader, station);
  }

  /**
   * Share only exact unchanged endpoints, and carry an arbitrary selected
   * bracket trial directly into its final phase read. No trial-station map,
   * failed preparation, whole part or physical Hessian is cached.
   */
  export function create(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    ends: IAutoMovieHumanHeadTapeStation.CreateEnds,
  ): IAutoMovieHumanHeadTapeStation.IOutput {
    return implementation.create(reader, ends);
  }

  /**
   * Keep quadrature inside each original scalar span instead of integrating
   * across its knot planes.
   */
  export function partition(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    plane: IAutoMovieHumanHeadTapeSource.IPlane,
  ): number[] {
    return implementation.partition(reader, plane);
  }

  /** Restore a native local vector without an origin translation. */
  export function vector(
    frame: IAutoMovieLoftSectionFrame,
    local: IAutoMovieHumanHeadTapeStation.VectorLocal,
  ): AutoMovieVector3Tuple {
    return implementation.vector(frame, local);
  }
}
