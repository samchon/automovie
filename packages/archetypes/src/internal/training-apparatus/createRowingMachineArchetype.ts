import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { ROWING_MACHINE_BANDS } from "./ROWING_MACHINE_BANDS";
import { ROWING_MACHINE_LEGS } from "./ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_UNITS } from "./ROWING_MACHINE_UNITS";
import { declareRowingMachine } from "./declareRowingMachine";

type Dimension = AutoMovieArchetypeRowingMachine.Dimension;

/** Authored diameter of a chain whose author measures none, metres. */
const CHAIN: number = 0.006;

/** Declare a rowing machine (an ergometer). */
export function createRowingMachineArchetype(
  params: AutoMovieArchetypeRowingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRowingMachine.Affordance, Dimension> {
  const { location, id, legs, fan, ...sizes } = params;
  const { bands, limits } = statedOrPublished<Dimension>(ROWING_MACHINE_BANDS, ROWING_MACHINE_UNITS, sizes);
  // The legs give what the author leaves out of the seat's height and the mass.
  const given = (["seatHeight", "mass"] as const).filter((key) => sizes[key] === undefined);
  const figures = (name: AutoMovieArchetypeRowingMachine.Legs) => ({
    figures: Object.fromEntries(given.map((key) => [key, ROWING_MACHINE_LEGS[name][key]])) as Partial<Record<Dimension, number>>,
  });
  const measured = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured RowingMachine geometry.",
  } as const;
  return declareRowingMachine(withReference<Dimension>({
    family: "rowingMachine",
    units: ROWING_MACHINE_UNITS,
    seed,
    fixed: { ...sizes, fanDiameter: fan?.diameter, fanThickness: fan?.thickness },
    limits: {
      ...limits,
      ...authoredLimits<Dimension>(ROWING_MACHINE_UNITS, {
        ...(sizes.seatHeight === undefined ? {} : { seatHeight: "The seat stands above the floor." }),
        ...(sizes.mass === undefined ? {} : { mass: "The machine is weighed." }),
        ...(fan === undefined ? {} : { fanDiameter: "The fan is round.", fanThickness: "The fan has a thickness." }),
      }),
      handleWidth: measured,
      rail: measured,
      seatWidth: measured,
      seatDepth: measured,
      seatThickness: measured,
      reach: measured,
      plateWidth: measured,
      plateHeight: measured,
      plateThickness: measured,
      tilt: { ...measured, unit: "degrees", maximum: 90, open: "both" },
      grip: measured,
      footDepth: measured,
      caseWidth: measured,
      caseHeight: measured,
      caseDepth: measured,
      handleRise: measured,
      handleInset: measured,
      plateInset: measured,
      plateGap: measured,
      seatTravel: measured,
      handleTravel: measured,
    },
    // @todo Waits for geometry's relation between parts: seat and handle clear of
    // the plates and the housing over their whole travel, plates and housing within
    // the feet, the fan inside its housing. It replaces these inequalities.
    constraints: [
      { terms: { seatThickness: 1, rail: 1, seatHeight: -1 }, maximum: 0, reason: "Support the seat above the rail." },
      { terms: { reach: 1, seatDepth: 1, seatTravel: 1, length: -1 }, maximum: 0, reason: "Keep the full seat on the rail at the finish." },
      { terms: { handleInset: 1, handleTravel: 1, length: -1 }, maximum: 0, reason: "The handle stops within the frame." },
      { terms: { caseDepth: 1, grip: 0.5, handleInset: -1 }, maximum: 0, reason: "The handle clears the housing at the catch." },
      { terms: { plateGap: 1, plateWidth: 2, width: -1 }, maximum: 0, reason: "Both stretchers fit within the machine width." },
      { terms: { plateInset: 1, plateThickness: 1, reach: -1 }, maximum: 0, reason: "The seat stops behind the feet." },
      { terms: { footDepth: 2, length: -1 }, maximum: 0, reason: "Separate the two supports." },
      { terms: { caseWidth: 1, width: -1 }, maximum: 0, reason: "Housing fits inside the footprint." },
      ...(fan === undefined ? [] : [
        { terms: { fanDiameter: 1, caseDepth: -1 }, maximum: 0, reason: "The fan turns inside the length of its housing." },
        { terms: { fanDiameter: 1, caseHeight: -1 }, maximum: 0, reason: "The fan turns inside the height of its housing." },
        { terms: { fanThickness: 1, caseWidth: -1 }, maximum: 0, reason: "The fan turns inside the width of its housing." },
      ]),
    ],
    bands,
    choices: given.length === 0
      ? {}
      : { legs: { value: legs, options: { standard: figures("standard"), tall: figures("tall") } } },
  }, { chain: CHAIN }), params);
}
