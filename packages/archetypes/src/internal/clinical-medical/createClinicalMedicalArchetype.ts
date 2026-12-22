import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { declareBandageRoll } from "./declareBandageRoll";
import { declareMedicalThermometer } from "./declareMedicalThermometer";
import { declareStethoscope } from "./declareStethoscope";
import { declareStretcher } from "./declareStretcher";
import { declareSyringe } from "./declareSyringe";
import { CLINICAL_UNITS } from "./CLINICAL_UNITS";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** A stethoscope, syringe, thermometer, bandage roll or stretcher. */
export function createClinicalMedicalArchetype(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const draw = authoredKindDraw<Dimension, AutoMovieArchetypeClinicalMedical.Kind>(
    "clinicalMedical",
    CLINICAL_UNITS,
    {
      stethoscope: ["chestDiameter", "chestThickness", "tubeDiameter", "stemLength", "armLength", "earSpread", "earDiameter", "mass"],
      syringe: ["barrelLength", "barrelDiameter", "flangeDiameter", "needleLength", "needleDiameter", "capLength", "stroke", "mass"],
      medicalThermometer: ["length", "width", "thickness", "probeLength", "probeDiameter", "buttonSize", "travel", "mass"],
      bandageRoll: ["diameter", "coreDiameter", "width", "tailLength", "tailThickness", "mass"],
      stretcher: ["length", "width", "poleDiameter", "handleLength", "thickness", "footHeight", "mass"],
    },
    params.kind,
    params,
    seed,
    params.kind === "syringe"
      ? [
          { terms: { capLength: 1, needleLength: -1 }, minimum: 0, reason: "The cap covers the needle." },
          { terms: { barrelLength: 1, stroke: -1 }, minimum: 0, reason: "The plunger's stroke stays in the barrel." },
        ]
      : params.kind === "bandageRoll"
        ? [{ terms: { diameter: 1, coreDiameter: -1 }, minimum: 0, reason: "The cloth winds round the core." }]
        : [],
  );
  if (params.kind === "stethoscope") return declareStethoscope(params, draw);
  if (params.kind === "syringe") return declareSyringe(params, draw);
  if (params.kind === "medicalThermometer") return declareMedicalThermometer(params, draw);
  if (params.kind === "bandageRoll") return declareBandageRoll(params, draw);
  return declareStretcher(params, draw);
}
