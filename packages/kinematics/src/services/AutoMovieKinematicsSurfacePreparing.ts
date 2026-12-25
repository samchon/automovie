import type {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometrySurfaceLineOperations,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { listLines } from "../internal/frame-reading/listLines";
import { listGaps } from "../internal/surface-touch/listGaps";

/**
 * Prepare the solids of a rig for whoever reads them often.
 *
 * Nothing is kept here. The caller holds what it is given, as long as it reads the rig, and hands
 * it on with the body. A body without it is read alike, and prepares what it needs each time.
 */
export namespace AutoMovieKinematicsSurfacePreparing {
  /** What a body can carry beside its rig. */
  export interface ISurfaces {
    /** Gives the solids of its rig as lines meet them. Absent, they are prepared when a line is laid. */
    readonly lines?: () => readonly ILine[];

    /** Gives the solids of its rig as distances from them are read. Absent, one is prepared when it touches. */
    readonly gaps?: () => IGaps;
  }

  /** A solid of a link as lines are met with it. */
  export interface ILine {
    /** Number of the link. */
    readonly link: number;

    /** The solid in the axes of the link, or of the world for a ground. */
    readonly body: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody;

    /** Whether its axes are those of the world. */
    readonly inWorld: boolean;
  }

  /** The solids that sites name, by their ids, `null` for one of which nothing is a surface. */
  export type IGaps = ReadonlyMap<
    string,
    AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null
  >;

  /**
   * Prepare every solid of a rig for lines that are laid onto it.
   *
   * A solid without a surface is left out. What is wrong with it is told where the rig is
   * read. The cost is one tree for each mesh and next to nothing for any other solid.
   */
  export function lines(rig: IAutoMovieResolvedRig): readonly ILine[] {
    return listLines(rig);
  }

  /**
   * Prepare the solids that sites of a rig name for the distances of surfaces that meet there.
   *
   * What is wrong with a solid is told where the rig is read. The cost is one tree for each mesh
   * and a few sums for any other solid.
   */
  export function gaps(rig: IAutoMovieResolvedRig): IGaps {
    return listGaps(rig);
  }
}
