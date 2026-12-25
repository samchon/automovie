import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { ROWING_MACHINE_LEGS } from "./ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_REFERENCE } from "./ROWING_MACHINE_REFERENCE";
import { ROWING_MACHINE_UNITS } from "./ROWING_MACHINE_UNITS";
import { declareRowingMachine } from "./declareRowingMachine";

/** Declare a rowing machine (an ergometer). */
export function createRowingMachineArchetype(
  params: AutoMovieArchetypeRowingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRowingMachine.Affordance, Dimension> {
  const { location, id, legs, fan, ...sizes } = params;
  return declareRowingMachine(withReference<Dimension>({
    family: "rowingMachine",
    units: ROWING_MACHINE_UNITS,
    seed,
    fixed: { ...sizes, fanDiameter: fan?.diameter, fanThickness: fan?.thickness, fanOpening: fan?.opening, fanStay: fan?.stay },
    limits: {
      ...authoredLimits<Dimension>(ROWING_MACHINE_UNITS, {
        length: "The rail has a length.",
        width: "The machine stands on two spread feet.",
        rail: "The rail has a thickness.",
        chain: "The chain has a thickness.",
        handleWidth: "The handle reaches to both hands.",
        grip: "The hands close round the handle.",
        handleRise: "The handle rests over the rail.",
        handleInset: "The handle rests behind the machine's front.",
        handleTravel: "The handle is drawn back.",
        seatWidth: "The seat has a width.",
        seatDepth: "The seat has a depth.",
        seatThickness: "The seat has a thickness.",
        seatTravel: "The seat slides back.",
        reach: "The seat stands behind the machine's front.",
        plateWidth: "A foot plate has a width.",
        plateHeight: "A foot plate has a length.",
        plateThickness: "A foot plate has a thickness.",
        plateInset: "The foot plates stand behind the machine's front.",
        plateGap: "The two foot plates stand apart.",
        footDepth: "The machine's feet have a depth.",
        caseWidth: "The housing has a width.",
        caseHeight: "The housing has a height.",
        caseDepth: "The housing has a depth.",
        ...(fan === undefined ? {} : {
          fanDiameter: "The fan is round.",
          fanThickness: "The fan has a thickness.",
          fanOpening: "The housing is open round its fan.",
          fanStay: "The stays that hold the fan have a thickness.",
        }),
      }),
      tilt: {
        required: true, minimum: 0, maximum: 90, open: "both", unit: "degrees",
        source: "A foot plate leans back between lying and standing upright.",
      },
    },
    ...(fan === undefined ? {} : { laws: FAN_LAWS }),
    // The seat is wider than its rail, so these rows keep it there. The rows
    // about width and handle hold the machine's own footprint, and those about
    // the fan leave the wall that its opening is cut in.
    constraints: [
      { terms: { seatThickness: 1, rail: 1, seatHeight: -1 }, maximum: 0, reason: "Support the seat above the rail." },
      { terms: { reach: 1, seatDepth: 1, seatTravel: 1, length: -1 }, maximum: 0, reason: "Keep the full seat on the rail at the finish." },
      { terms: { handleInset: 1, handleTravel: 1, length: -1 }, maximum: 0, reason: "The handle stops within the frame." },
      { terms: { plateGap: 1, plateWidth: 2, width: -1 }, maximum: 0, reason: "Both stretchers fit within the machine width." },
      { terms: { caseWidth: 1, width: -1 }, maximum: 0, reason: "Housing fits inside the footprint." },
      ...(fan === undefined ? [] : [
        { terms: { fanDiameter: 1, caseDepth: -1 }, maximum: 0, reason: "The fan turns inside the length of its housing." },
        { terms: { fanDiameter: 1, caseHeight: -1 }, maximum: 0, reason: "The fan turns inside the height of its housing." },
        { terms: { fanThickness: 1, caseWidth: -1 }, maximum: 0, reason: "The fan turns inside the width of its housing." },
        { terms: { fanDiameter: 1, fanOpening: -1 }, maximum: 0, reason: "The fan turns inside the opening of its housing." },
        { terms: { fanOpening: 1, caseDepth: -1 }, maximum: 0, reason: "The opening is cut within the length of the housing." },
        { terms: { fanOpening: 1, caseHeight: -1 }, maximum: 0, reason: "The opening is cut within the height of the housing." },
        { terms: { fanStay: 4, fanThickness: 1, caseWidth: -1 }, maximum: 0, reason: "The stays stand in the housing beside the fan." },
      ]),
    ],
    // The legs give what the author leaves out of the seat's height and the mass.
    choices: {
      legs: modelChoice<Dimension>(legs, ROWING_MACHINE_LEGS, ROWING_MACHINE_UNITS, {
        seatHeight: "The seat stands above the floor.",
        mass: "The machine is weighed.",
      }),
    },
  }, ROWING_MACHINE_REFERENCE), params);
}

type Dimension = AutoMovieArchetypeRowingMachine.Dimension;

/**
 * The estimated law of what holds a fan where the author measures nothing: the
 * rim of its opening lies midway between the fan and the housing's nearest
 * side, and a stay takes half of the room beside the fan.
 */
const FAN_LAWS = {
  fanOpening: scaled(
    0.5,
    sum(quantity<Dimension>("fanDiameter"), {
      operator: "min",
      left: quantity<Dimension>("caseDepth"),
      right: quantity<Dimension>("caseHeight"),
    }),
  ),
  fanStay: scaled(
    1 / 8,
    difference(quantity<Dimension>("caseWidth"), quantity<Dimension>("fanThickness")),
  ),
} as const;
