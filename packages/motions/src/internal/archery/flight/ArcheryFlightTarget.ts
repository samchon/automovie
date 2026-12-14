import type { IArcheryFlightPlaneTarget } from "./IArcheryFlightPlaneTarget";
import type { IArcheryFlightSphereTarget } from "./IArcheryFlightSphereTarget";

/** A fixed impact target an arrow can strike and embed into. */
export type ArcheryFlightTarget =
  | IArcheryFlightPlaneTarget
  | IArcheryFlightSphereTarget;
