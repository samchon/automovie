import type { AutoMovieCoreGroundImprint } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionImprint,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

/**
 * An existing road-car drive and its authored tyre-track sections.
 */
export interface IVehicleImprint<
  Link extends string,
> extends Pick<AutoMovieCoreGroundImprint.IProps, "ground" | "material"> {
  /** The successful plan from `drive`. */
  plan: IAutoMovieMotionEntityPlan<Link>;

  /** The sheet used to drive the entity, with the wheels' rolling radii. */
  vehicle: IAutoMovieVehicleAckermann<Link>;

  /** Loaded sections in nondecreasing start order on the drive's film clock. */
  contacts: readonly (IAutoMovieMotionImprint.IWheel & { readonly wheel: Link })[];
}
