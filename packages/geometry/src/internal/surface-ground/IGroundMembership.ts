import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepared ground membership, analytic ray-plane projection, and conservative
 * XZ box-coverage evaluator over an ordered set of environment grounds.
 */
export interface IGroundMembership {
  /** Number of prepared grounds in declaration order. */
  readonly count: number;

  /**
   * Resolve footprint membership at `(x, z)` across all grounds in declaration
   * order, checking outer edges, holes, and competing supports.
   */
  readonly at: (
    x: number,
    z: number,
    rounding?: number,
  ) => IGroundMembership.IPointResult;

  /**
   * Intersect ray `origin + lambda * direction` against prepared planar grounds,
   * checking ray domain `[minLambda, maxLambda]`, outer edges, holes, competing
   * surfaces, nonplanar overlaps, and ties with outward rounding.
   */
  readonly projectRay: (
    origin: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    minLambda?: number,
    maxLambda?: number,
  ) => IGroundMembership.IRayResult;

  /**
   * Conservatively classify whether an entire XZ rectangle `[minX, maxX] x [minZ, maxZ]`
   * stays strictly inside one hole-free planar ground with zero competing supports,
   * returning outward-rounded height bounds `[minHeight, maxHeight]` when certified.
   */
  readonly boundBox: (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
  ) => IGroundMembership.IBoxResult;
}

export namespace IGroundMembership {
  export type IPointResult =
    | {
        readonly status: "inside";
        readonly index: number;
        readonly surfaceId: string;
        readonly height: number;
        readonly normal: IAutoMovieVector3 | null;
        readonly onBoundary: boolean;
        /** Additional ground indices in declaration order that also contain `(x, z)`. */
        readonly competing: readonly number[];
      }
    | {
        readonly status: "hole";
        readonly index: number;
        readonly surfaceId: string;
        readonly competing: readonly number[];
      }
    | {
        readonly status: "outside";
      };

  export type IRayResult =
    | {
        readonly status: "hit";
        readonly index: number;
        readonly surfaceId: string;
        readonly lambda: number;
        readonly point: IAutoMovieVector3;
        readonly normal: IAutoMovieVector3;
        readonly onBoundary: boolean;
        /** Additional planar ground indices hit strictly farther along the ray. */
        readonly competing: readonly number[];
      }
    | {
        readonly status: "miss";
      }
    | {
        readonly status: "unresolved";
        readonly reason: "parallel" | "nonplanar" | "uncertain" | "tie";
        readonly candidates: readonly number[];
      };

  export type IBoxResult =
    | {
        readonly status: "single_plane";
        readonly index: number;
        readonly surfaceId: string;
        readonly minHeight: number;
        readonly maxHeight: number;
        readonly normal: IAutoMovieVector3;
      }
    | {
        readonly status: "outside";
      }
    | {
        readonly status: "unresolved";
        readonly reason: "multiple" | "nonplanar" | "hole" | "edge";
        readonly candidates: readonly number[];
      };
}
