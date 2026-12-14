import type { IOrbitAscentCoastPhase } from "./IOrbitAscentCoastPhase";
import type { IOrbitAscentPoweredPhase } from "./IOrbitAscentPoweredPhase";

export type IOrbitAscentPhase = IOrbitAscentPoweredPhase | IOrbitAscentCoastPhase;
