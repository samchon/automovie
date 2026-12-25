import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../internal/leg-solving/IPasses";
import type { IWay as Way } from "../internal/way-playing/IWay";
import { layWays } from "../internal/way-playing/layWays";

/** Lay the ways that the paths of a staging state. */
export namespace AutoMovieKinematicsWayLaying {
  /** A declared path between the moment at which it is laid and the one at which it is played. */
  export type IWay = Way;

  /**
   * Lay every declared path in space and find its least seconds.
   *
   * A course of two points and more begins at the first of them. One that states a single
   * place, or a route, begins where the body's start puts its frame. A way whose points
   * alone decide its pace is laid over time, once their moments have seconds, so its thing
   * does not halt at them.
   *
   * Where the limits of the rig cannot be followed along a way, or leave it no time, that is told
   * and the way takes the time that it is given. A speed that is stated at an end bounds the time
   * from above without any limit too.
   *
   * A course that cannot be followed as it is stated has the nearest way beside its finding, and that
   * one is laid. One that leaves no way at all costs its own statement alone: every other way stands beside
   * its finding.
   */
  export function lay(props: {
    readonly passes: IPasses;
    readonly staging: IAutoMovieResolvedStaging;
    readonly reads: IAutoMovieResolvedReads;
  }): IAutoMovieStagingResult<readonly IWay[], readonly IWay[]> {
    return layWays(props);
  }
}
