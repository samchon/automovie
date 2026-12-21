import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { ROWING_MACHINE_BANDS } from "./ROWING_MACHINE_BANDS";
import { ROWING_MACHINE_LEGS } from "./ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_UNITS } from "./ROWING_MACHINE_UNITS";
import { declareRowingMachine } from "./declareRowingMachine";

/** Declare a rowing machine (an ergometer). */
export function createRowingMachineArchetype(
  params: AutoMovieArchetypeRowingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
  const measured = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured RowingMachine geometry.",
  } as const;
  const fixed: Partial<Record<AutoMovieArchetypeRowingMachine.Dimension, number>> = {};
  for (const key of Object.keys(ROWING_MACHINE_UNITS) as AutoMovieArchetypeRowingMachine.Dimension[]) {
    const value: unknown = Reflect.get(params, key);
    if (typeof value === "number") fixed[key] = value;
  }
  return declareRowingMachine({
    family: "rowingMachine",
    units: ROWING_MACHINE_UNITS,
    seed,
    fixed,
    limits: {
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
    constraints: [
      { terms: { seatThickness: 1, rail: 1, seatHeight: -1 }, maximum: 0, reason: "Support the seat above the rail." },
      { terms: { reach: 1, seatDepth: 1, seatTravel: 1, length: -1 }, maximum: 0, reason: "Keep the full seat on the rail at the finish." },
      { terms: { handleInset: 1, handleTravel: 1, length: -1 }, maximum: 0, reason: "The handle stops within the frame." },
      { terms: { caseDepth: 1, grip: 0.5, handleInset: -1 }, maximum: 0, reason: "The handle clears the housing at the catch." },
      { terms: { plateGap: 1, plateWidth: 2, width: -1 }, maximum: 0, reason: "Both stretchers fit within the machine width." },
      { terms: { plateInset: 1, plateThickness: 1, reach: -1 }, maximum: 0, reason: "The seat stops behind the feet." },
      { terms: { footDepth: 2, length: -1 }, maximum: 0, reason: "Separate the two supports." },
      { terms: { caseWidth: 1, width: -1 }, maximum: 0, reason: "Housing fits inside the footprint." },
    ],
    bands: ROWING_MACHINE_BANDS,
    choices: {
      legs: {
        value: params.legs,
        options: {
          standard: { figures: ROWING_MACHINE_LEGS.standard },
          tall: { figures: ROWING_MACHINE_LEGS.tall },
        },
      },
    },
  }, params);
}
