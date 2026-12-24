import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClinicalMedical } from "../../models/props/equipment/AutoMovieArchetypeClinicalMedical";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { CLINICAL_BUILDS } from "./CLINICAL_BUILDS";
import { CLINICAL_UNITS } from "./CLINICAL_UNITS";
import { declareBandageRoll } from "./declareBandageRoll";
import { declareMedicalThermometer } from "./declareMedicalThermometer";
import { declareNeedleCap } from "./declareNeedleCap";
import { declareStethoscope } from "./declareStethoscope";
import { declareStretcher } from "./declareStretcher";
import { declareSyringe } from "./declareSyringe";

type Dimension = AutoMovieArchetypeClinicalMedical.Dimension;

const KINDS = {
  stethoscope: [
    "chestDiameter",
    "chestThickness",
    "tubeDiameter",
    "stemLength",
    "armLength",
    "earSpread",
    "earDiameter",
    "mass",
  ],
  syringe: [
    "barrelLength",
    "barrelDiameter",
    "flangeDiameter",
    "needleLength",
    "needleDiameter",
    "stroke",
    "mass",
  ],
  needleCap: ["barrelDiameter", "needleLength", "capLength", "mass"],
  medicalThermometer: [
    "length",
    "width",
    "thickness",
    "probeLength",
    "probeDiameter",
    "buttonSize",
    "travel",
    "mass",
  ],
  bandageRoll: [
    "diameter",
    "coreDiameter",
    "width",
    "tailLength",
    "tailThickness",
    "mass",
  ],
  stretcher: [
    "length",
    "width",
    "poleDiameter",
    "handleLength",
    "thickness",
    "footHeight",
    "mass",
  ],
} as const satisfies Readonly<
  Record<AutoMovieArchetypeClinicalMedical.Kind, readonly Dimension[]>
>;

/** A stethoscope, syringe, needle cap, thermometer, bandage roll or stretcher. */
export function createClinicalMedicalArchetype(
  params: AutoMovieArchetypeClinicalMedical.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClinicalMedical.Affordance,
  Dimension
> {
  const hub = {
    ...CLINICAL_BUILDS.syringe,
    ...(params.kind === "syringe" ? params.build : undefined),
  }.hub;
  const { cover, plate, window, key, nose } = {
    ...CLINICAL_BUILDS.medicalThermometer,
    ...(params.kind === "medicalThermometer" ? params.build : undefined),
  };
  const { under } = {
    ...CLINICAL_BUILDS.bandageRoll,
    ...(params.kind === "bandageRoll" ? params.build : undefined),
  };
  const draw = authoredKindDraw<
    Dimension,
    AutoMovieArchetypeClinicalMedical.Kind
  >("clinicalMedical", CLINICAL_UNITS, KINDS, params.kind, params, seed, [
    {
      terms: { stemLength: 1, chestDiameter: -1.5, tubeDiameter: -1 },
      minimum: 0,
      reason: "The tube reaches from the yoke to the chestpiece.",
    },
    {
      terms: { chestThickness: 1, tubeDiameter: -1 },
      minimum: 0,
      reason: "The chestpiece is no thinner than its tube.",
    },
    {
      terms: { earSpread: 1, tubeDiameter: -3 },
      minimum: 0,
      reason: "The ear tubes spread from the yoke.",
    },
    {
      terms: { capLength: 1, needleLength: -1, barrelDiameter: -0.5 },
      minimum: 0,
      reason: "The cap covers the needle and its hub.",
    },
    {
      terms: { flangeDiameter: 1, barrelDiameter: -1.05 },
      minimum: 0,
      reason: "The flange stands out from the barrel.",
    },
    {
      terms: { barrelDiameter: hub.width, needleDiameter: -1 },
      minimum: 0,
      reason: "The needle is thinner than its hub.",
    },
    {
      terms: { thickness: cover, travel: -1.2 },
      minimum: 0,
      reason: "The pressed key stays in the case.",
    },
    {
      terms: { width: plate.width, buttonSize: -1.2 },
      minimum: 0,
      reason: "The key fits the case's cover.",
    },
    {
      terms: {
        length: window.along - window.length / 2 - key,
        buttonSize: -0.6,
      },
      minimum: 0,
      reason: "The key lies beside the display.",
    },
    {
      terms: { probeLength: 1, length: -0.02 - nose.length },
      minimum: 0,
      reason: "The probe reaches beyond the nose.",
    },
    {
      terms: { thickness: nose.root, probeDiameter: -nose.tip },
      minimum: 0,
      reason: "The nose narrows to the probe.",
    },
    {
      terms: { diameter: 1, coreDiameter: -1.2 },
      minimum: 0,
      reason: "The cloth winds round the core.",
    },
    {
      terms: { tailLength: 1, diameter: -0.5 - under },
      minimum: 0,
      reason: "The tail reaches out from under the roll.",
    },
    {
      terms: { width: 1, poleDiameter: -4 },
      minimum: 0,
      reason: "The poles lie apart beside the canvas.",
    },
    {
      terms: { poleDiameter: 0.5, thickness: -1 },
      minimum: 0,
      reason: "The canvas is thinner than its poles.",
    },
    {
      terms: { footHeight: 1, poleDiameter: 1 },
      minimum: params.kind === "stretcher" ? (params.sag ?? 0) : 0,
      reason: "The loaded canvas stays off the ground.",
    },
  ]);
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
