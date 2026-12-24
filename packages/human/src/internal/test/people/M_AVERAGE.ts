import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import type { IMotionHumanPerson } from "./IMotionHumanPerson";

/**
 * The average man (1.75 m) of the ANSUR 1988 survey: Human parameters in
 * millimetres and mass in kilograms.
 *
 * The numbers were calculated once. Body, hands, feet, head length, breadth and
 * girth and the ears are the means of the survey for the given stature and mass
 * under a joint normal distribution of its measures. Other measures of the face are
 * published means, scaled by the breadth or the height of the face. The fat share
 * follows from the body mass index (Deurenberg et al. 1991).
 */
export const M_AVERAGE: IMotionHumanPerson = {
  mass: 78.36467405880832,
  params: M_AVERAGE_PARAMETERS,
};
