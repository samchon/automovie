import type {
  AutoMovieHumanSex,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_HAND_PROPORTIONS } from "../../hand/hand-proportions/HUMAN_HAND_PROPORTIONS";
import { humanPalmLengthOf } from "../../hand/hand-proportions/humanPalmLengthOf";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_PART_MEASURES } from "../../measure-estimate/HUMAN_PART_MEASURES";
import type { HumanMeasureName } from "../../measure-estimate/HumanMeasureName";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { prepareHumanMeasureSystem } from "../../measure-estimate/prepareHumanMeasureSystem";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import type { IHumanBodyBox } from "../IHumanBodyBox";
import type { IHumanFootFrame } from "../IHumanFootFrame";
import type { IHumanHandMeasures } from "../IHumanHandMeasures";
import { HUMAN_BODY_BOX_FIELDS } from "../body-box/HUMAN_BODY_BOX_FIELDS";
import { humanBodyBoxPlace } from "../body-box/humanBodyBoxPlace";
import { humanBodyFatNavy } from "../body-fat/humanBodyFatNavy";
import { readHumanMassOfFat } from "../body-fat/readHumanMassOfFat";
import { HUMAN_BODY_RELATIONS } from "./HUMAN_BODY_RELATIONS";
import { HUMAN_STATED_MEASURES } from "./HUMAN_STATED_MEASURES";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomySexOf } from "./humanBodyAnatomySexOf";
import { humanSeatHeightOf } from "./humanSeatHeightOf";

/** Resolve the skin calipers and their findings without preparing independent extremity readers. */
export function humanBodyAnatomyPrepare(
  params: IAutoMovieHumanParameters,
  notes: IAutoMovieConstructionDiagnostic[] | undefined,
  demand: "measures",
): IAutoMovieHumanBodyMeasures;
/**
 * Every body measure of a person under its published name: the person's own, else the
 * most likely one for a person with all the measures that are known
 * (`estimateHumanMeasures`), else that of `HUMAN_BODY_RELATIONS` or, for the seat, of
 * `humanSeatHeightOf`.
 *
 * @param params Public input.
 * @returns The shared measures and each hand's, arm's, foot's and leg's own dimensions in world mm.
 */
export function humanBodyAnatomyPrepare(
  params: IAutoMovieHumanParameters,
  notes?: IAutoMovieConstructionDiagnostic[],
): IHumanBodyDefinition;
export function humanBodyAnatomyPrepare(
  params: IAutoMovieHumanParameters,
  notes?: IAutoMovieConstructionDiagnostic[],
  demand?: "measures",
): IHumanBodyDefinition | IAutoMovieHumanBodyMeasures {
  const given: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const sex: AutoMovieHumanSex = humanBodyAnatomySexOf(params);
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  validateStatedBodyAnatomy(given);
  // A stated share of fat tells the mass of a person whose trunk was not taped;
  // include it in the conditioning set before inverting acrossBackShoulderWidth.
  const fat: ReturnType<typeof readHumanMassOfFat> = readHumanMassOfFat(params);
  const extra = fat !== null && fat.mass > 0 ? { mass: fat.mass } : undefined;
  if (fat !== null && extra === undefined) {
    notes?.push({
      node: "body",
      contract: "bodyFatPercentage",
      detail: `Stated body fat ${given.bodyFatPercentage}% at age ${fat.age} implies non-positive mass (${fat.mass.toFixed(1)} kg); preserving body estimate from other measures.`,
    });
  }
  const system = prepareHumanMeasureSystem();
  const known: ReturnType<typeof readHumanMeasures> = readHumanMeasures(
    params,
    {
      system,
      ...(extra && { extra }),
      ...(notes ? { notes } : {}),
    },
  );
  const estimate: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
    known,
    sex,
    params.body.ageYears,
    system,
    demand === "measures" ? (given.buttockHeight === undefined ? SEAT : BODY) : undefined,
    notes && ((name: HumanMeasureName, effective: number): void => {
      const unit: string = name === "mass" ? "kg" : "mm";
      notes.push({
        node: "body",
        contract: name === "mass" ? "bodyFatPercentage" : name,
        detail: `${name} of ${known[name]} ${unit} is outside the survey range for this build. Its influence on inferred skeletal dimensions stops at ${effective} ${unit}.`,
      });
    }),
  );
  function likely(name: HumanMeasureName): number {
    return estimate[name].value;
  }

  const measures: IAutoMovieHumanBodyMeasures = {
    sex,
  } as IAutoMovieHumanBodyMeasures;
  for (const name of BODY) measures[name] = likely(name);
  for (
    const name of
    Object.keys(HUMAN_BODY_RELATIONS) as (keyof typeof HUMAN_BODY_RELATIONS)[]
  ) {
    const { of, value } = HUMAN_BODY_RELATIONS[name];
    measures[name] =
      given[name] ?? (of === null ? value[k] : value[k] * measures[of]);
  }
  for (const name of HUMAN_STATED_MEASURES) {
    const value: number | undefined = given[name];
    if (value !== undefined) measures[name] = value;
  }
  for (const { breadth, depth, girth } of Object.values(
    HUMAN_BODY_BOX_FIELDS,
  )) {
    const placed: IHumanBodyBox.IPlaceResult = humanBodyBoxPlace(
      { breadth: given[breadth], depth: given[depth], girth: given[girth] },
      {
        breadth: measures[breadth],
        depth: measures[depth],
        girth: measures[girth],
      },
    );
    measures[breadth] = placed.breadth;
    measures[depth] = placed.depth;
    measures[girth] = placed.girth;
  }
  measures.buttockHeight = given.buttockHeight ?? humanSeatHeightOf(sex, {
    stature: measures.stature,
    crotchHeight: (inseam("left") + ankle("left") + inseam("right") + ankle("right")) / 2,
  });
  measures.bodyFatPercentage = given.bodyFatPercentage ?? humanBodyFatNavy(
    sex, measures.stature, measures.neckCircumference, measures.waistCircumference, measures.hipCircumference, notes,
  );
  if (demand === "measures") return measures;
  return { params, measures, mass: likely("mass"), foot, hand, arm, leg };

  function inseam(side: "left" | "right"): number {
    return params.extremities?.legs?.[side]?.inseam ?? likely("inseam");
  }

  function ankle(side: "left" | "right"): number {
    return params.extremities?.feet?.[side]?.ankleHeight ?? likely("ankleHeight");
  }

  function arm(
    side: "left" | "right",
  ): ReturnType<IHumanBodyDefinition["arm"]> {
    const own: NonNullable<IAutoMovieHumanExtremityDimensions["arms"]>["left"] | undefined =
      params.extremities?.arms?.[side];
    return {
      upperArmLength: own?.upperArmLength ?? likely("upperArmLength"),
      forearmLength: own?.forearmLength ?? likely("forearmLength"),
    };
  }

  function leg(
    side: "left" | "right",
  ): ReturnType<IHumanBodyDefinition["leg"]> {
    const own: NonNullable<IAutoMovieHumanExtremityDimensions["legs"]>["left"] | undefined =
      params.extremities?.legs?.[side];
    return {
      inseam: own?.inseam ?? likely("inseam"),
      midpatellaHeight: own?.midpatellaHeight ?? likely("midpatellaHeight"),
    };
  }

  function foot(side: "left" | "right"): IHumanFootFrame.IDimensions {
    const own: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] | undefined =
      params.extremities?.feet?.[side];
    const length: number = own?.footLength ?? likely("footLength");
    return {
      length,
      breadth: own?.footBreadth ?? likely("footBreadth"),
      ankle: own?.ankleHeight ?? likely("ankleHeight"),
      // One length to the ball is stated for both feet, so feet of two lengths have it at one share.
      ball: length * likely("ballOfFootLength") / likely("footLength"),
    };
  }

  function hand(side: "left" | "right"): IHumanHandMeasures {
    const own: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] | undefined =
      params.extremities?.hands?.[side];
    const length: number = own?.handLength ?? likely("handLength");
    return {
      length,
      palm: own?.palmLength ?? humanPalmLengthOf(length, sex),
      breadth: own?.handBreadth ?? likely("handBreadth"),
      thumb: own?.thumbLength ?? HUMAN_HAND_PROPORTIONS.thumb[k] * length,
      ...(own?.indexFingerLength !== undefined && { index: own.indexFingerLength }),
      ...(own?.ringFingerLength !== undefined && { ring: own.ringFingerLength }),
      ...(own?.littleFingerLength !== undefined && { little: own.littleFingerLength }),
    };
  }
}

/** The surveyed measures that are fields of the body. */
const BODY: readonly Exclude<HumanMeasureName, (typeof HUMAN_PART_MEASURES)[number]>[] =
  (Object.keys(HUMAN_MEASURE_TABLE.female) as HumanMeasureName[]).filter(
    (
      name,
    ): name is Exclude<HumanMeasureName, (typeof HUMAN_PART_MEASURES)[number]> =>
      !(HUMAN_PART_MEASURES as readonly string[]).includes(name));

/** Of the separate head, hand, foot and mass variables, only ankle height enters the seat. */
const SEAT: readonly HumanMeasureName[] = [...BODY, "ankleHeight"];

/** Positive-only stated body fields that must be finite positive numbers when present. */
const POSITIVE_BODY_FIELDS: readonly (keyof IAutoMovieHumanBodyAnatomy)[] = [
  ...BODY,
  ...HUMAN_STATED_MEASURES.filter((site) =>
    site !== "trapeziusSlope" && site !== "breastSag" && site !== "breastUpperFullness"),
  "wristSkinBreadth",
  "wristDepth",
  "buttockHeight",
];

/** Refuse invalid stated numeric body measures instead of silently replacing them with estimates. */
function validateStatedBodyAnatomy(given: IAutoMovieHumanBodyAnatomy): void {
  for (const name of POSITIVE_BODY_FIELDS) {
    const value = given[name];
    if (value === undefined || (typeof value === "number" &&
      value > 0 && value < Infinity))
      continue;
    throw new RangeError(
      `humanBodyAnatomyPrepare: stated ${name} must be a positive finite number; got ${String(value)}.`,
    );
  }
  const sag = given.breastSag;
  if (sag !== undefined && !(typeof sag === "number" && sag >= 0 && sag < Infinity))
    throw new RangeError(`humanBodyAnatomyPrepare: stated breastSag must be a nonnegative finite distance, got ${String(sag)}.`);
  const slope = given.trapeziusSlope;
  if (slope !== undefined && !(typeof slope === "number" && slope >= 0 && slope <= 90))
    throw new RangeError(`humanBodyAnatomyPrepare: stated trapeziusSlope must be in [0, 90], got ${String(slope)}.`);
  const fullness = given.breastUpperFullness;
  if (fullness !== undefined && !(typeof fullness === "number" && fullness >= 0 && fullness <= 100))
    throw new RangeError(`humanBodyAnatomyPrepare: stated breastUpperFullness must be in [0, 100], got ${String(fullness)}.`);
  // A stated percentage can be zero even though a section length cannot.
  const fat: number | undefined = given.bodyFatPercentage;
  if (fat === undefined || (typeof fat === "number" && fat >= 0 && fat <= 100)) return;
  throw new RangeError(`humanBodyAnatomyPrepare: stated bodyFatPercentage must be in [0, 100], got ${String(fat)}.`);
}
