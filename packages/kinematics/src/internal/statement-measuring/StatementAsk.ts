import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { IComfortUse } from "../motion-measuring/IComfortUse";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { AskedDirection } from "./AskedDirection";
import type { IAskedRange } from "./IAskedRange";
import type { ISeenPart } from "./ISeenPart";
import type { ISurfacesAsk } from "./ISurfacesAsk";

/**
 * What one statement asks at one second, before any pose is read.
 *
 * It stays the same while a pose is searched, so it is read from the statement once.
 */
export type StatementAsk =
  | {
      /** Six directions between two frames. */
      readonly type: "hold";
      readonly a: IAutoMovieResolvedFrame;
      readonly b: IAutoMovieResolvedFrame;
      /** How the surfaces of both are compared, or `null` where the frames meet. */
      readonly surfaces: ISurfacesAsk | null;
      readonly directions: readonly AskedDirection[];
      readonly tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">;
    }
  | {
      /** One frame at a place and attitude in another one. */
      readonly type: "place";
      readonly frame: IAutoMovieResolvedFrame;
      readonly in: IAutoMovieResolvedFrame;
      readonly at: IAutoMovieRigidTransform;
      /** Velocity of that place in the axes of `in`, or `null` when it is not asked. */
      readonly velocity: Required<IAutoMovieStagingVelocity> | null;
      readonly shift: boolean;
      readonly turn: boolean;
      readonly tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">;
    }
  | {
      /** One measure within bounds. */
      readonly type: "measure";
      readonly reader: Extract<IMeasureReader, { readonly type: "distance" | "angle" | "coordinate" }>;
      readonly asked: IAskedRange;
      readonly tolerance: number;
    }
  | {
      /** The sum of what is read of some parts by how they stand in a frame. */
      readonly type: "seen";
      readonly base: IAutoMovieResolvedFrame;
      readonly parts: readonly ISeenPart[];
      readonly unit: AutoMovieStagingUnit;
      readonly asked: IAskedRange;
      readonly tolerance: number;
    }
  | {
      /** What the values of some coordinates of a body cost by their comfort. */
      readonly type: "comfort";
      readonly body: number;
      readonly uses: readonly IComfortUse[];
      readonly asked: IAskedRange;
      readonly tolerance: number;
    }
  | {
      /** Values of single coordinates. */
      readonly type: "values";
      readonly values: readonly StatementAsk.IValue[];
      readonly tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">;
    }
  | {
      /** The distances of the pairs of solids that name the statement. */
      readonly type: "solids";
      /** Bounds of the least distance, or `null` when each pair keeps its own gap. */
      readonly asked: IAskedRange | null;
      readonly tolerance: number;
    };

export namespace StatementAsk {
  /** One coordinate, or all of a share, with its value. */
  export interface IValue {
    readonly use: IAutoMovieResolvedCoordinateUse;
    readonly asked: IAskedRange;
  }
}
