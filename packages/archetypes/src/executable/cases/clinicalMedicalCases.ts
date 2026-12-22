import { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelEndPromise as travelPromise } from "./internal/travelEndPromise";

const create = AutoMovieArchetypeClinicalMedical.create;
const layout = AutoMovieArchetypeClinicalMedical.REFERENCE;
const file = "src/executable/cases/clinicalMedicalCases.ts";

/** What a clinician needs of the equipment. */
export const clinicalMedicalCases: Readonly<Record<string, IArchetypeCase>> = {
  "clinicalMedical-stethoscope": {
    create: () => create({ location: { file, line: 15, column: 19 }, kind: "stethoscope", ...layout.stethoscope }, 1),
    promises: [RESTING_PROMISE, facingPromise("chestpiece", "y", 180)],
  },
  "clinicalMedical-syringe": {
    create: () => create({ location: { file, line: 19, column: 19 }, kind: "syringe", ...layout.syringe }, 1),
    promises: [RESTING_PROMISE, facingPromise("needleTip", "x", 0)],
  },
  "clinicalMedical-syringe-drawn": {
    create: () => create({ location: { file, line: 23, column: 19 }, kind: "syringe", ...layout.syringe }, 1),
    state: travelEndState("plunger"),
    promises: [travelPromise("plunger")],
  },
  "clinicalMedical-syringe-uncapped": {
    create: () => create({ location: { file, line: 28, column: 19 }, kind: "syringe", ...layout.syringe }, 1),
    state: travelEndState("cap"),
    promises: [travelPromise("cap")],
  },
  "clinicalMedical-thermometer": {
    create: () => create({ location: { file, line: 33, column: 19 }, kind: "medicalThermometer", ...layout.medicalThermometer }, 1),
    promises: [RESTING_PROMISE, facingPromise("probeTip", "x", 0), facingPromise("display", "y", 0)],
  },
  "clinicalMedical-thermometer-pressed": {
    create: () => create({ location: { file, line: 37, column: 19 }, kind: "medicalThermometer", ...layout.medicalThermometer }, 1),
    state: travelEndState("button"),
    promises: [travelPromise("button")],
  },
  "clinicalMedical-bandage": {
    create: () => create({ location: { file, line: 42, column: 19 }, kind: "bandageRoll", ...layout.bandageRoll }, 1),
    promises: [RESTING_PROMISE],
  },
  "clinicalMedical-stretcher": {
    create: () => create({ location: { file, line: 46, column: 19 }, kind: "stretcher", ...layout.stretcher }, 1),
    promises: [RESTING_PROMISE, facingPromise("bedSurface", "y", 0)],
  },
  "clinicalMedical-short-cap": {
    create: () => create({ location: { file, line: 50, column: 19 }, kind: "syringe", ...layout.syringe, capLength: 0.01 }, 1),
    refused: true,
  },
};
