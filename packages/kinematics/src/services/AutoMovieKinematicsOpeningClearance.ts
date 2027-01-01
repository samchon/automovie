import type { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartFrame,
  IAutoMoviePartPlay,
  IAutoMoviePartUndecided,
  IAutoMovieRigSolid,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { prepareOpeningClearance } from "../internal/opening-clearance/prepareOpeningClearance";

/** Measure how moving bodies pass a resting or moving opening in a playback. */
export namespace AutoMovieKinematicsOpeningClearance {
  /** A single opening and its travelers, admitted and resolved by the caller. */
  export interface IProps {
    /** Reduce each pair for a whole-play verdict or retain every interruption for a route. */
    readonly until: "whole" | "each";
    /** The playback supplying placement, holding and jump times. */
    readonly motion: IAutoMovieStagedMotion;
    /** Indices of the playback bodies by id, including the door when it moves. */
    readonly numbers: ReadonlyMap<string, number>;
    /** The admitted path, body ids, interval and required gap in metres. */
    readonly input: IAutoMoviePartPlay.IClearanceInput;
    /** Only the requested opening. */
    readonly opening: {
      /** Body that moves the door, or null when all obstacles rest. */
      readonly body: string | null;
      /** Stationary obstacles in world space and in declaration order. */
      readonly rests: readonly {
        readonly id: string;
        readonly solids: readonly IAutoMovieRigSolid[];
      }[];
    };
    /** A bounds evaluator already prepared for this obstacle, if one exists. */
    readonly bounds?: (solid: IAutoMovieRigSolid) =>
      ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds> | undefined;
    /** Attach the caller's location to a travel or shape preparation failure. */
    readonly report: (issue: Pick<IAutoMovieError, "kind" | "value" | "expected" | "reason" | "fix">) => IAutoMovieError;
  }

  /** One proven continuous clearance breach span inside `[from, to)`. */
  export interface IBlockedPiece extends IAutoMovieMotionInterval {
    /** Declaration order of the pair within this motion segment. */
    readonly order?: number;
    readonly pair: readonly [string, string];
    readonly witness: readonly [IAutoMoviePartFrame, IAutoMoviePartFrame];
    readonly gapUpperBound: number;
    /** The witnessed gap is strictly smaller than this rounded upper endpoint. */
    readonly gapUpperBoundExclusive?: true;
  }

  /** One undecided continuous clearance span inside `[from, to)`. */
  export interface IUndecidedPiece extends IAutoMovieMotionInterval {
    readonly reason: IAutoMoviePartUndecided["reason"];
  }

  /** Ordered continuous clearance pieces prior to single-verdict reduction. */
  export interface IResult {
    readonly admitted: boolean;
    readonly minimumLowerBound: number;
    /** Isolated obstructions with equal start and end, separate from blocked durations. */
    readonly points?: readonly IBlockedPiece[];
    readonly blocked: readonly IBlockedPiece[];
    readonly undecided: readonly IUndecidedPiece[];
    readonly errors: readonly IAutoMovieError[];
  }

  /** Prepare once per route or playback. No link is read until its admitted opening is requested. */
  export function prepare(): (props: IProps) => IResult {
    return prepareOpeningClearance();
  }
}
