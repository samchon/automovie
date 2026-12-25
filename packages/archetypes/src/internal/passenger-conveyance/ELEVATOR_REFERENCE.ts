import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/**
 * The sizes a lift has until its author states others, metres.
 *
 * The plan is the least accessible car with a centred door, which the standard
 * gives as minima, so an author may state a larger or a smaller car.
 *
 * @reference 2010 ADA Standards for Accessible Design, 407.4.1 and Table 407.4.1,
 *   https://www.access-board.gov/ada/chapter/ch04/: inside car 80 in (2030 mm) side
 *   to side, 54 in (1370 mm) from the back wall to the inside face of the door and
 *   51 in (1295 mm) to the front return, each a minimum.
 * @reference KONE, KSS 280 signalisation,
 *   https://www.kone.com.au/Images/KONE%20KSS280%20Signalisation_tcm46-17878.pdf:
 *   the landing call station, 58 x 180 mm and 15 mm thick.
 * @reference KONE, MonoSpace 4 DX Core and Pro planning guide, p. 9,
 *   https://www.kone.co.uk/Images/KONE-MonoSpace-4-DX-Core-and-Pro-Planning-Guide-GBIR_tcm45-139450.pdf:
 *   the landing door's narrow frame, 50 mm wide all round.
 *
 * The call button, its stroke, the panel's plate and margin and every clearance
 * are estimated.
 */
export const ELEVATOR_REFERENCE: Readonly<
  Partial<Record<AutoMovieArchetypeElevator.Dimension, number>>
> = {
  width: 2.03,
  depth: 1.37,
  returnDepth: 1.295,
  frame: 0.05,
  leafGap: 0.01,
  stationWidth: 0.058,
  stationHeight: 0.18,
  stationDepth: 0.015,
  callButton: 0.035,
  callTravel: 0.003,
  buttonGap: 0.0005,
  panelPlate: 0.012,
  panelMargin: 0.02,
};
