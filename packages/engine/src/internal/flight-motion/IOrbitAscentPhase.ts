import type { IOrbitAscentPoweredPhase } from "./IOrbitAscentPoweredPhase";
import type { IOrbitAscentCoastPhase } from "./IOrbitAscentCoastPhase";

export type IOrbitAscentPhase = IOrbitAscentPoweredPhase | IOrbitAscentCoastPhase;
