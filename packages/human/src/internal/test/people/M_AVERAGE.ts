import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import type { IMotionHumanPerson } from "./IMotionHumanPerson";

/**
 * `m-average`, the average man (1.75 m), of the ANSUR 1988 boundary population:
 * the Human parameters (millimetres) and the surveyed mass (kilograms) of
 * `HumanPopulation.params(end)` and `HumanPopulation.measures(end).mass` of the
 * motions package's capture harness for this end of its sweep.
 */
export const M_AVERAGE: IMotionHumanPerson = {
  mass: 78.36467405880832,
  params: M_AVERAGE_PARAMETERS,
};
