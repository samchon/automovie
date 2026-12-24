import type { IPopulationFinding } from "./IPopulationFinding";

/** End at the first finding, for a caller that has nowhere to hand one on. */
export function refusePopulation({ message }: IPopulationFinding): never {
  throw new RangeError(message);
}
