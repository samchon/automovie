import type { IPopulationFinding } from "./IPopulationFinding";

/** Take one finding of a population that is compiled beside it. */
export type TellPopulation = (finding: IPopulationFinding) => void;
