import type {
  IAutoMovieDirections,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";

/** One measure of a statement with everything that it names already found. */
export type IMeasureReader =
  | {
      readonly type: "distance";
      readonly from: IAutoMovieResolvedFrame;
      readonly to: IAutoMovieResolvedFrame;
      readonly along: IAutoMovieVector3 | null;
    }
  | {
      readonly type: "angle";
      readonly from: IAutoMovieResolvedFrame;
      readonly to: IAutoMovieResolvedFrame;
      readonly axisA: IAutoMovieVector3;
      readonly axisB: IAutoMovieVector3;
      readonly about: IAutoMovieVector3 | null;
    }
  | {
      readonly type: "direction";
      readonly from: IAutoMovieResolvedFrame;
      readonly to: IAutoMovieResolvedFrame;
      readonly direction: keyof IAutoMovieDirections;
      /** Number of the moment from which surfaces lie on each other, or -1 where the frames meet. */
      readonly surfaces: number;
      /** Relation whose material point replaces the named site on a cord. */
      readonly along?: IAutoMovieResolvedStatement;
      /** Frame pair prepared for the exact interval of this question, shared by its directions. */
      readonly track?: ITrack;
    }
  | {
      /** How far the speed of the second frame in the axes of the first is from a wanted one. */
      readonly type: "speed";
      readonly from: IAutoMovieResolvedFrame;
      readonly to: IAutoMovieResolvedFrame;
      readonly turning: boolean;
      /** Metres or degrees per second. */
      readonly want: IAutoMovieVector3;
    }
  | { readonly type: "coordinate"; readonly use: IAutoMovieResolvedCoordinateUse }
  | { readonly type: "load"; readonly relation: number; readonly part: "normal" | "across" }
  | { readonly type: "slip"; readonly relation: number }
  | {
      readonly type: "travel";
      readonly frame: IAutoMovieResolvedFrame;
      readonly in: IAutoMovieResolvedFrame;
      /** Number of the moment from which the way counts. */
      readonly since: number;
    }
  | {
      readonly type: "solids";
      readonly a: IAutoMovieResolvedSet;
      readonly b: IAutoMovieResolvedSet;
      readonly inside: boolean;
      /** A passage already reading these same sets over this interval of this motion. */
      readonly source?: IMeasureSource;
    }
  | { readonly type: "cover"; readonly of: IAutoMovieResolvedFrame; readonly on: IAutoMovieResolvedFrame }
  | { readonly type: "volume"; readonly of: IAutoMovieResolvedSet; readonly plane: IAutoMovieResolvedFrame }
  | { readonly type: "support"; readonly bodies: Int32Array }
  | {
      readonly type: "comfort";
      readonly body: number;
      /** The coordinates that count, or `null` for all that state a comfort. */
      readonly by: readonly IAutoMovieResolvedCoordinateUse[] | null;
    }
  | { readonly type: "effort"; readonly use: IAutoMovieResolvedCoordinateUse }
  | { readonly type: "power"; readonly body: number }
  | { readonly type: "rate"; readonly of: IMeasureReader };
