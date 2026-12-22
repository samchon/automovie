import type {
  IAutoMovieMotionHumanPosturalMood,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { GaitDraw } from "../human-gait/GaitDraw";
import type { IGaitKnot } from "../human-gait/IGaitKnot";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";

/** One route with everything that its plan reads, before any pose is solved. */
export interface ITravelRequest {
  readonly part: Extract<IHumanAction.Part, { type: "travel" }>;

  /** The body and the stance that it enters the route with. */
  readonly stance: IStanceMeasure;

  /** Lengths of the body beside its legs, metres. */
  readonly lengths?: {
    readonly stature?: number;
    readonly upperArm?: number;
    readonly forearm?: number;
    readonly shoulderHalfWidth?: number;
    readonly upperArmRadius?: number;
    readonly chestBreadth?: number;
    readonly chestDepth?: number;

    /** The sternum ahead of the root. */
    readonly sternum?: number;
  };

  /** Seconds between the route's two instants. The steps take their own time when absent. */
  readonly seconds?: number;

  /** Seconds from the action's start to the route's; 0 when absent. Heading keys count from the action's start. */
  readonly opening?: number;

  /** Seconds from the route's start at which the body stands on `pass`. */
  readonly passes?: number;

  /** Whether the stated pace is the fastest that a medium allows, so a window may slow it. */
  readonly fastest?: boolean;

  readonly mood?: Pick<IAutoMovieMotionHumanPosturalMood, "stanceWidth" | "cadence">;

  /** What the steps vary by. They are even when absent. */
  readonly draw?: GaitDraw;

  /** A value drawn evenly from [0, 1) for an index, which a drift reads. The body keeps to its way when absent. */
  readonly wander?: (index: number) => number;

  /** The world frames of what the route names, as they stand when it opens. */
  readonly resolved?: {
    readonly target?: ITravelRequest.IPlace;
    readonly pass?: ITravelRequest.IPlace;

    /** One place for each `via`. */
    readonly via?: readonly IAutoMovieVector3[];

    /** The two surfaces of a gap on the way, each with its +Y toward the other. */
    readonly between?: { readonly first: IAutoMovieRigidTransform; readonly second: IAutoMovieRigidTransform };

    /** The target's own path in seconds from the route's start, where it moves. */
    readonly path?: readonly IGaitKnot[];

    /** What the chest faces, in seconds from the route's start. One knot where it stands still. */
    readonly facing?: readonly IGaitKnot[];

    /** The path of the place kept in a formation, in seconds from the route's start. */
    readonly station?: readonly IGaitKnot[];

    /** The performers to pass, as circles on the floor. */
    readonly avoid?: readonly { readonly at: IAutoMovieVector3; readonly radius: number }[];

    /** The beats of the declared track, in seconds from the route's start. */
    readonly beats?: readonly number[];
  };
}

export namespace ITravelRequest {
  /** A place on the floor, with its heading where it has one. */
  export type IPlace = Pick<IAutoMovieRigidTransform, "position"> & Partial<Pick<IAutoMovieRigidTransform, "rotation">>;
}
