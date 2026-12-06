import type { IAutoMoviePhysicalSimulationInput } from "@automovie/interface";

/** A support limb of a body's support-tracking pattern. */
export type IPhysicalSupportTrackingLimb = NonNullable<
  IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
>["pattern"]["limbs"][number];
