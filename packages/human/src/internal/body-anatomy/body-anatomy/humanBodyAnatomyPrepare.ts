import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_HAND_PROPORTIONS } from "../../hand/hand-proportions/HUMAN_HAND_PROPORTIONS";
import { humanPalmLengthOf } from "../../hand/hand-proportions/humanPalmLengthOf";
import type { HumanMeasureName } from "../../measure-estimate/HumanMeasureName";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { readHumanMeasures } from "../../measure-estimate/readHumanMeasures";
import type { IHumanBodyBox } from "../IHumanBodyBox";
import type { IHumanFootFrame } from "../IHumanFootFrame";
import type { IHumanHandMeasures } from "../IHumanHandMeasures";
import { HUMAN_BODY_BOX_FIELDS } from "../body-box/HUMAN_BODY_BOX_FIELDS";
import { humanBodyBoxPlace } from "../body-box/humanBodyBoxPlace";
import { humanBodyFatNavy } from "../body-fat/humanBodyFatNavy";
import { humanMassOfFat } from "../body-fat/humanMassOfFat";
import { HUMAN_BODY_ANATOMY_CERVICALE_FORWARD } from "./HUMAN_BODY_ANATOMY_CERVICALE_FORWARD";
import { HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE } from "./HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE";
import { HUMAN_BODY_ANATOMY_HIP_FORWARD } from "./HUMAN_BODY_ANATOMY_HIP_FORWARD";
import { HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE } from "./HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE } from "./HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM } from "./HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomySexOf } from "./humanBodyAnatomySexOf";

/**
 * Every body measure of a person under its published name: the person's own, else the
 * most likely one for a person with all the measures that are known
 * (`estimateHumanMeasures`).
 *
 * @param params Public input.
 * @returns The shared measures and each hand's and foot's own dimensions in world mm.
 */
export function humanBodyAnatomyPrepare(
  params: IAutoMovieHumanParameters,
): IHumanBodyDefinition {
  const given: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const sex: AutoMovieHumanSex = humanBodyAnatomySexOf(params);
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  const known: ReturnType<typeof readHumanMeasures> = readHumanMeasures(params);
  // A stated share of fat tells the mass of a person whose trunk was not taped.
  if (
    given.bodyFatPercentage !== undefined &&
    given.waistCircumference === undefined &&
    given.hipCircumference === undefined
  )
    known.mass = humanMassOfFat(given.bodyFatPercentage, sex, estimateHumanMeasures(known, sex).stature.value);
  const estimate: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(known, sex);
  function likely(name: HumanMeasureName): number {
    return estimate[name].value;
  }

  function box(level: IHumanBodyBox.Level): IHumanBodyBox.IPlaceResult {
    const fields: IHumanBodyBox.IFields =
      HUMAN_BODY_BOX_FIELDS[level];
    return humanBodyBoxPlace(
      { breadth: given[fields.breadth], depth: given[fields.depth], girth: given[fields.girth] },
      { breadth: likely(fields.breadth), depth: likely(fields.depth), girth: likely(fields.girth) },
    );
  }
  const chest: IHumanBodyBox.IPlaceResult = box("chest");
  const waist: IHumanBodyBox.IPlaceResult = box("waist");
  const hip: IHumanBodyBox.IPlaceResult = box("hip");
  const forearm: number = likely("forearmCircumference");
  // The skin calipers of a wrist were published as shares of the forearm tape. The bony
  // bistyloid breadth is a separate observation.
  const wrist: IHumanBodyBox.IPlaceResult = humanBodyBoxPlace(
    {
      breadth: given.wristSkinBreadth,
      depth: given.wristDepth,
      girth: given.wristCircumference,
    },
    {
      breadth: HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM.breadth * forearm,
      depth: HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM.depth * forearm,
      girth: likely("wristCircumference"),
    },
  );

  const measures: IAutoMovieHumanBodyMeasures = {
    sex,
    stature: likely("stature"),
    chestCircumference: chest.girth,
    underbustCircumference: likely("underbustCircumference"),
    waistCircumference: waist.girth,
    // ESTIMATE. No survey takes the top hip girth. ISO 8559-1 5.3.12 puts its level midway
    // between the waist and the hip, so it is the mean of their girths. A high iliac crest
    // or a low belly makes the real girth larger.
    highHipCircumference: given.highHipCircumference ?? (waist.girth + hip.girth) / 2,
    hipCircumference: hip.girth,
    neckBaseCircumference: likely("neckBaseCircumference"),
    neckCircumference: likely("neckCircumference"),
    bustPointWidth: likely("bustPointWidth"),
    backNeckToWaist: likely("backNeckToWaist"),
    acrossBackShoulderWidth:
      given.acrossBackShoulderWidth ??
      // Lower bound before the surface exists. Project the two segments
      // from the acromia to cervicale into the frontal plane. Curvature
      // and sagittal offsets can only increase their combined length.
      Math.hypot(likely("biacromialBreadth"), 2 * (likely("cervicaleHeight") - likely("acromialHeight"))),
    sideNeckToBustPoint: likely("sideNeckToBustPoint"),
    upperArmLength: likely("upperArmLength"),
    forearmLength: likely("forearmLength"),
    upperArmCircumference: likely("upperArmCircumference"),
    axillaryArmCircumference: likely("axillaryArmCircumference"),
    elbowCircumference: likely("elbowCircumference"),
    forearmCircumference: forearm,
    wristCircumference: wrist.girth,
    // ESTIMATE. The half axes a fifth of the way from radiale to stylion, as
    // shares of the forearm tape, are published (Perry et al. 2021, Front.
    // Robot. AI 8:576783, Table 3, supination, six subjects). Their tape lies
    // at the elbow crease; the largest relaxed forearm girth stands for it.
    forearmBreadth: given.forearmBreadth ?? 2 * 0.1749 * forearm,
    forearmDepth: given.forearmDepth ?? 2 * 0.1365 * forearm,
    wristSkinBreadth: wrist.breadth,
    wristDepth: wrist.depth,
    handCircumference: likely("handCircumference"),
    inseam: likely("inseam"),
    thighCircumference: likely("thighCircumference"),
    lowerThighCircumference: likely("lowerThighCircumference"),
    kneeCircumference: likely("kneeCircumference"),
    calfCircumference: likely("calfCircumference"),
    biacromialBreadth: likely("biacromialBreadth"),
    acromialHeight: likely("acromialHeight"),
    cervicaleHeight: likely("cervicaleHeight"),
    sideNeckPointHeight: likely("sideNeckPointHeight"),
    suprasternaleHeight: likely("suprasternaleHeight"),
    axillaHeight: likely("axillaHeight"),
    waistHeight: likely("waistHeight"),
    chestBreadth: chest.breadth,
    chestDepth: chest.depth,
    waistBreadth: waist.breadth,
    waistDepth: waist.depth,
    hipBreadth: hip.breadth,
    buttockDepth: hip.depth,
    bideltoidBreadth: likely("bideltoidBreadth"),
    bicristalBreadth: likely("bicristalBreadth"),
    elbowBreadth: likely("elbowBreadth"),
    wristBreadth: likely("wristBreadth"),
    kneeBreadth: likely("kneeBreadth"),
    bimalleolarBreadth: likely("bimalleolarBreadth"),
    ankleCircumference: likely("ankleCircumference"),
    heelBreadth: likely("heelBreadth"),
    ballOfFootLength: likely("ballOfFootLength"),
    ballOfFootCircumference: likely("ballOfFootCircumference"),
    heelAnkleCircumference: likely("heelAnkleCircumference"),
    instepLength: likely("instepLength"),
    glutealFurrowHeight: likely("glutealFurrowHeight"),
    midpatellaHeight: likely("midpatellaHeight"),
    calfHeight: likely("calfHeight"),
    crotchLength: likely("crotchLength"),
    posteriorCrotchLength: likely("posteriorCrotchLength"),
    kyphoticAngle: given.kyphoticAngle ?? HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE[k],
    lordoticAngle: given.lordoticAngle ?? HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE[k],
    craniovertebralAngle:
      given.craniovertebralAngle ?? HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE,
    hipForward: given.hipForward ?? HUMAN_BODY_ANATOMY_HIP_FORWARD * likely("stature"),
    cervicaleForward: given.cervicaleForward ?? HUMAN_BODY_ANATOMY_CERVICALE_FORWARD * likely("stature"),
    thumbBreadth: likely("thumbBreadth"),
    bodyFatPercentage:
      given.bodyFatPercentage ??
      humanBodyFatNavy(sex, likely("stature"), likely("neckCircumference"), waist.girth, hip.girth),
  };
  return { params, measures, mass: likely("mass"), foot, hand };

  function foot(side: "left" | "right"): IHumanFootFrame.IDimensions {
    const own: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] | undefined =
      params.extremities?.feet?.[side];
    return {
      length: own?.footLength ?? likely("footLength"),
      breadth: own?.footBreadth ?? likely("footBreadth"),
      ankle: own?.ankleHeight ?? likely("ankleHeight"),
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
