import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeClinicalMedical } from "../../../../templates/props/AutoMovieArchetypeClinicalMedical";

export const CLINICAL_MEDICAL_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeClinicalMedical.Kind>({
    stethoscope: true,
    syringe: true,
    needleCap: true,
    medicalThermometer: true,
    bandageRoll: true,
    stretcher: true,
  }),
} as const;
