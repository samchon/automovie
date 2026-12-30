import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { CLINICAL_UNITS } from "./CLINICAL_UNITS";
import { clinicalDraw } from "./clinicalDraw";
import { declareBandageRoll } from "./declareBandageRoll";
import { declareMedicalThermometer } from "./declareMedicalThermometer";
import { declareNeedleCap } from "./declareNeedleCap";
import { declareStethoscope } from "./declareStethoscope";
import { declareStretcher } from "./declareStretcher";
import { declareSyringe } from "./declareSyringe";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

/** A stethoscope, syringe, needle cap, thermometer, bandage roll or stretcher. */
export function createClinicalMedicalArchetype(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const fixed: Partial<Record<Dimension, number>> = {};
  for (const key of Object.keys(CLINICAL_UNITS) as Dimension[]) {
    const value = key === "sag" ? (params.kind === "stretcher" ? params.sag : undefined) : params[key];
    if (value !== undefined) fixed[key] = value;
  }
  const draw = clinicalDraw(params, fixed, seed);
  switch (params.kind) {
    case "stethoscope":
      return declareStethoscope(params, draw);
    case "syringe":
      return declareSyringe(params, draw);
    case "needleCap":
      return declareNeedleCap(params, draw);
    case "medicalThermometer":
      return declareMedicalThermometer(params, draw);
    case "bandageRoll":
      return declareBandageRoll(params, draw);
    case "stretcher":
      return declareStretcher(params, draw);
  }
}
