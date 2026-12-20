import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/** The even rows and columns of a blend's doubled normal check. */
export interface ISolidGridReadings {
  readonly stations: readonly number[];
  readonly phases: readonly number[];
  readonly jets: readonly ISolidSurfaceJet1[];
}
