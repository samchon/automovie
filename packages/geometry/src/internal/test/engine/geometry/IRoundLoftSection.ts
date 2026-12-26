import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewSectionField } from "../../../../geometry/loft/IAutoMovieViewSectionField";

/**
 * A chain read at one station where its section is a circle with a known centre
 * and radius.
 */
export interface IRoundLoftSection {
  /** The law that owns the section there. */
  name: string;

  /** The chain to read. */
  chain: IAutoMovieLoftChain;

  /** Station to read. */
  station: number;

  /** Centre with its first and second derivative along the station. */
  centre: readonly [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple];

  /** Radius with its first and second derivative along the station. */
  radius: IAutoMovieViewSectionField.IStationJet;
}
