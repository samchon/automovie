import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { ITravelCarriage } from "./ITravelCarriage";
import type { IBlockedRoute } from "./IBlockedRoute";
import type { IGapTurn } from "./IGapTurn";

/** A route as steps, before any pose is solved. Seconds count from the route's start. */
export interface ITravelPlan {
  readonly entry: IAutoMovieRigidTransform;

  /** The root where the route ends. */
  readonly exit: IAutoMovieRigidTransform;

  readonly seconds: number;

  /** The walks, turns and stops of the route, each from rest to rest, without a gap between them. */
  readonly plans: readonly {
    readonly start: number;
    readonly plan: IGaitPlan;

    /** Metres that a swinging foot rises. */
    readonly lift: number;
  }[];

  /** Every step in order, with the middle of the sole that it plants. */
  readonly footfalls: readonly {
    readonly leave: number;
    readonly time: number;
    readonly side: AutoMovieHumanSide;
    readonly point: IAutoMovieVector3;
  }[];

  readonly carriage: ITravelCarriage;

  /**
   * The gap for which the body turns and keeps the arms still at its sides, with
   * the root over the middle of the soles in its own heading. They swing all the
   * way when absent.
   */
  readonly stills?: { readonly turned: IGapTurn; readonly root: IAutoMovieVector3 };

  /** The prop walked on. Every place is a world place as the prop stood at the route's start. */
  readonly on?: string;

  /** Why the route ends before its target. */
  readonly refusal?: IBlockedRoute;
}
