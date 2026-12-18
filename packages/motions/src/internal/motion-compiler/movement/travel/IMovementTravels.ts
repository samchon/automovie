import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IMovementTravel } from "./IMovementTravel";

/** Every joint an entity drives, and what its travels publish. */
export interface IMovementTravels {
  /** The film seconds of the travels' own clocks; null without one. */
  readonly span: IAutoMovieMotionInterval | null;

  /** Their cues in time order. */
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];

  /** Their cycles in declared order. */
  readonly cycles: readonly IAutoMovieMotionCycle[];

  /** Each driven joint's value at a film second, by link. */
  readonly values: (t: number) => Readonly<Record<string, number>>;

  /** The root's frame in the course's frame; none when no body wave turns it. */
  readonly lead: NonNullable<IMovementTravel["lead"]> | undefined;

  /** World frames of the parts without a rig; empty to show the root. */
  readonly parts: NonNullable<IMovementTravel["parts"]>;

  /** The one wind its sways bend in, as the first authored it; none without a sway. */
  readonly wind: IAutoMovieWind | undefined;
}
