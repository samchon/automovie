import type { AutoMovieHumanSide, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IGaitContact } from "./IGaitContact";

/** One foot's swing from its bearing to the next. */
export interface IGaitStep {
  side: AutoMovieHumanSide;

  /** The second the foot leaves. */
  leave: number;

  /** The second it lands, later than `leave`. */
  land: number;

  /** The sole's frame after landing, as `IGaitStance.feet` gives it. */
  place: IAutoMovieRigidTransform;

  /** Whether the sole stays on the floor on its way. */
  slide?: boolean;

  /** What the contact that it lands in takes over. */
  landing?: Pick<IGaitContact, "over" | "flat" | "on">;
}
