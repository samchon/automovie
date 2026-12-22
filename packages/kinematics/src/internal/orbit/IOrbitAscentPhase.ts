import type { IOrbitAscentCoastPhase } from "./IOrbitAscentCoastPhase";
import type { IOrbitAscentSteeredPhase } from "./IOrbitAscentSteeredPhase";
import type { IOrbitAscentVerticalPhase } from "./IOrbitAscentVerticalPhase";

export type IOrbitAscentPhase = IOrbitAscentVerticalPhase | IOrbitAscentSteeredPhase | IOrbitAscentCoastPhase;
