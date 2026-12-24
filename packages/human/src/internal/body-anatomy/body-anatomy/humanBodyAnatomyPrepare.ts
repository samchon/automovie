import type {
  AutoMovieHumanSex,
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieHumanBodyBox,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanFootDimensionsExpected } from "../../foot/foot-frame/humanFootDimensionsExpected";
import { HUMAN_BODY_PATHS_BALL_OF_FOOT_ON_FOOT_BREADTH } from "../../kinematics/body-paths/HUMAN_BODY_PATHS_BALL_OF_FOOT_ON_FOOT_BREADTH";
import { HUMAN_BODY_PATHS_CROTCH_ON_HIP } from "../../kinematics/body-paths/HUMAN_BODY_PATHS_CROTCH_ON_HIP";
import { HUMAN_BODY_PATHS_HEEL_ANKLE_ON_FOOT_LENGTH } from "../../kinematics/body-paths/HUMAN_BODY_PATHS_HEEL_ANKLE_ON_FOOT_LENGTH";
import { HUMAN_BODY_PATHS_INSTEP_ON_FOOT_LENGTH } from "../../kinematics/body-paths/HUMAN_BODY_PATHS_INSTEP_ON_FOOT_LENGTH";
import { HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE } from "../../kinematics/body-paths/HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE";
import { humanBodyPathsLowerThigh } from "../../kinematics/body-paths/humanBodyPathsLowerThigh";
import { HUMAN_BODY_BOX_FIELDS } from "../body-box/HUMAN_BODY_BOX_FIELDS";
import { humanBodyBoxPlace } from "../body-box/humanBodyBoxPlace";
import { HUMAN_BODY_BREADTHS_BICRISTAL_ON_HIP_BREADTH } from "../body-breadths/HUMAN_BODY_BREADTHS_BICRISTAL_ON_HIP_BREADTH";
import { HUMAN_BODY_BREADTHS_BIDELTOID_ON_CHEST } from "../body-breadths/HUMAN_BODY_BREADTHS_BIDELTOID_ON_CHEST";
import { HUMAN_BODY_BREADTHS_BUTTOCK_DEPTH_ON_HIP } from "../body-breadths/HUMAN_BODY_BREADTHS_BUTTOCK_DEPTH_ON_HIP";
import { HUMAN_BODY_BREADTHS_CHEST_DEPTH_ON_CHEST } from "../body-breadths/HUMAN_BODY_BREADTHS_CHEST_DEPTH_ON_CHEST";
import { HUMAN_BODY_BREADTHS_HIP_BREADTH_ON_HIP } from "../body-breadths/HUMAN_BODY_BREADTHS_HIP_BREADTH_ON_HIP";
import { HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST } from "../body-breadths/HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST";
import { HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST } from "../body-breadths/HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST";
import { humanBodyFatNavy } from "../body-fat/humanBodyFatNavy";
import { HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_ANKLE_ON_CALF } from "./HUMAN_BODY_ANATOMY_ANKLE_ON_CALF";
import { HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH } from "./HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH";
import { HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE } from "./HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE } from "./HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE";
import { HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST } from "./HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST";
import { HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE } from "./HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE";
import { HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM } from "./HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM";
import { HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH } from "./HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH";
import { HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE } from "./HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE";
import { HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH } from "./HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH";
import { HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE } from "./HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE";
import { HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE } from "./HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE } from "./HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE";
import { HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_STATURE } from "./HUMAN_BODY_ANATOMY_STATURE";
import { HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_TAPE_FIELD } from "./HUMAN_BODY_ANATOMY_TAPE_FIELD";
import { HUMAN_BODY_ANATOMY_TAPE_ON_STATURE } from "./HUMAN_BODY_ANATOMY_TAPE_ON_STATURE";
import { HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH } from "./HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH";
import { HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE } from "./HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE";
import { HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST } from "./HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST";
import { HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM } from "./HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM";
import type { IHumanBodyDefinition } from "./IHumanBodyDefinition";
import { humanBodyAnatomySexOf } from "./humanBodyAnatomySexOf";

/**
 * Every body measure of a person under its published name, supplied or
 * derived. A tape or length left unknown takes its survey line on the
 * person's stature and sex, and an unknown stature the sex's survey mean.
 *
 * @param params Public input.
 * @returns The shared measures and paired foot dimensions in world mm.
 */
export function humanBodyAnatomyPrepare(
  params: IAutoMovieHumanParameters,
): IHumanBodyDefinition {
  const given: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const sex: AutoMovieHumanSex = humanBodyAnatomySexOf(params);
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  function line(
    fit: readonly [
      IAutoMovieAffineCoefficients,
      IAutoMovieAffineCoefficients,
    ],
    x: number,
  ): number {
    return fit[k].a + fit[k].b * x;
  }
  const stature: number = given.stature ?? HUMAN_BODY_ANATOMY_STATURE[k];

  // A tape or length is the person's, else its survey line on stature; the
  // top hip girth, which no survey takes, is an ESTIMATE: ISO 8559-1 5.3.12
  // puts its level midway between the waist and hip levels, and the girth is
  // taken as linear between them, so it is the girths' mean. A high iliac
  // crest or a low belly makes the real girth larger.
  function tape(name: IAutoMovieHumanBodyAnthropometry.TapeControl): number {
    return given[HUMAN_BODY_ANATOMY_TAPE_FIELD[name]] ??
      line(HUMAN_BODY_ANATOMY_TAPE_ON_STATURE[name], stature);
  }
  const sections = { chest: false, waist: false, hip: false };
  const measuredWaistHeight: number | undefined = given.waistHeight;
  function box(
    level: IAutoMovieHumanBodyBox.Level,
    control: IAutoMovieHumanBodyAnthropometry.TapeControl,
    breadth: readonly [
      IAutoMovieAffineCoefficients,
      IAutoMovieAffineCoefficients,
    ],
    depth: readonly [
      IAutoMovieAffineCoefficients,
      IAutoMovieAffineCoefficients,
    ],
  ): IAutoMovieHumanBodyBox.IPlaceResult {
    const fields: IAutoMovieHumanBodyBox.IFields =
      HUMAN_BODY_BOX_FIELDS[level];
    const width = given[fields.breadth];
    const thickness = given[fields.depth];
    const observed = given[fields.girth];
    sections[level] = width !== undefined || thickness !== undefined ||
      (level === "waist" && measuredWaistHeight !== undefined);
    // Two measured calipers tell more about an omitted tape than stature
    // does. The survey's breadth and depth lines on the girth add up to one
    // line, and the tape is the girth at which it gives the measured sum.
    const estimate: number = observed ?? (width !== undefined && thickness !== undefined
      ? (width + thickness - breadth[k].a - depth[k].a) / (breadth[k].b + depth[k].b)
      : line(HUMAN_BODY_ANATOMY_TAPE_ON_STATURE[control], stature));
    return humanBodyBoxPlace(
      {
        breadth: width,
        depth: thickness,
        girth: observed,
      },
      estimate,
      (g: number): number => line(breadth, g),
      (g: number): number => line(depth, g),
    );
  }
  const chest: IAutoMovieHumanBodyBox.IPlaceResult = box(
    "chest",
    "chest",
    HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST,
    HUMAN_BODY_BREADTHS_CHEST_DEPTH_ON_CHEST,
  );
  const natural: IAutoMovieHumanBodyBox.IPlaceResult = box(
    "waist",
    "waist",
    HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST,
    HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST,
  );
  const pelvis: IAutoMovieHumanBodyBox.IPlaceResult = box(
    "hip",
    "hip",
    HUMAN_BODY_BREADTHS_HIP_BREADTH_ON_HIP,
    HUMAN_BODY_BREADTHS_BUTTOCK_DEPTH_ON_HIP,
  );
  // The wrist's skin calipers are surveyed as shares of the forearm tape.
  // The survey's forearm and wrist tapes at the person's stature carry them
  // to the wrist tape, and the tape and either measured caliper constrain the
  // result at the same section. The bony bistyloid breadth is a separate
  // observation.
  const wristTape: number = line(
    HUMAN_BODY_ANATOMY_TAPE_ON_STATURE.wrist,
    stature,
  );
  const forearmOnWrist: number =
    line(HUMAN_BODY_ANATOMY_TAPE_ON_STATURE.forearm, stature) / wristTape;
  const wristGirth: number | undefined = given.wristCircumference;
  const wrist: IAutoMovieHumanBodyBox.IPlaceResult = humanBodyBoxPlace(
    {
      breadth: given.wristSkinBreadth,
      depth: given.wristDepth,
      girth: wristGirth,
    },
    wristGirth ?? wristTape,
    (g: number): number => HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM.breadth * forearmOnWrist * g,
    (g: number): number => HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM.depth * forearmOnWrist * g,
  );
  const waist: number = natural.girth;
  const hip: number = pelvis.girth;
  const t = {
    chest: chest.girth,
    underbust: tape("underbust"),
    waist,
    highHip: given.highHipCircumference ?? (waist + hip) / 2,
    hip,
    neckBase: tape("neckBase"),
    neck: tape("neck"),
    bustSpan: tape("bustSpan"),
    neckToWaist: tape("neckToWaist"),
    shoulderToApex: tape("shoulderToApex"),
    upperArmLength: tape("upperArmLength"),
    lowerArmLength: tape("lowerArmLength"),
    bicep: tape("bicep"),
    elbow: tape("elbow"),
    forearm: tape("forearm"),
    wrist: wrist.girth,
    handCircumference: tape("handCircumference"),
    inseam: tape("inseam"),
    thigh: tape("thigh"),
    knee: tape("knee"),
    calf: tape("calf"),
  };
  const biacromialBreadth: number =
    given.biacromialBreadth ??
      line(HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE, stature);

  // The natural waist stands at its surveyed share of the span from
  // trochanterion (on stature) to the person's cervicale.
  const cervicale: number =
    given.cervicaleHeight ??
      line(HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE, stature);
  const acromialHeight: number =
    given.acromialHeight ??
      line(HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE, stature);
  function waistHeight(): number {
    const trochanterion: number = line(
      HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE,
      stature,
    );
    return (
      trochanterion +
        HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE[k] * (cervicale -
        trochanterion)
    );
  }

  // The crotch by ISO 8559-1 5.7.6: the inside leg over the outer ankle
  // point, as the leg's construction places it.
  const feet: NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"] =
    params.extremities?.feet;
  let left: IAutoMovieHumanFootFrame.IDimensions | undefined;
  let right: IAutoMovieHumanFootFrame.IDimensions | undefined;
  let average: IAutoMovieHumanFootFrame.IDimensions | undefined;
  function readFoot(
    observation: NonNullable<typeof feet>["left"],
  ): IAutoMovieHumanFootFrame.IDimensions {
    return {
      length: observation.footLength,
      breadth: observation.footBreadth,
      ankle: observation.ankleHeight,
    };
  }
  function foot(side: "left" | "right"): IAutoMovieHumanFootFrame.IDimensions {
    if (feet === undefined) return { ...meanFoot() };
    if (side === "left") {
      left ??= readFoot(feet.left);
      return left;
    }
    right ??= readFoot(feet.right);
    return right;
  }
  function meanFoot(): IAutoMovieHumanFootFrame.IDimensions {
    if (average !== undefined) return average;
    if (feet === undefined) {
      average = humanFootDimensionsExpected(stature, k === 0 ? 1 : -1, 1);
      return average;
    }
    const a = foot("left");
    const b = foot("right");
    average = {
      length: (a.length + b.length) / 2,
      breadth: (a.breadth + b.breadth) / 2,
      ankle: (a.ankle + b.ankle) / 2,
    };
    return average;
  }
  const hands: NonNullable<
    IAutoMovieHumanParameters["extremities"]
  >["hands"] = params.extremities?.hands;
  function handBreadth(): number {
    return hands === undefined
      ? line(
          HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE,
          t.handCircumference,
        )
      : (hands.left.handBreadth + hands.right.handBreadth) / 2;
  }
  const crotchLength: number =
    given.crotchLength ??
    (given.posteriorCrotchLength === undefined
      ? line(HUMAN_BODY_PATHS_CROTCH_ON_HIP, t.hip)
      : given.posteriorCrotchLength /
        HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE[k]);
  const fat: number =
    given.bodyFatPercentage ??
    humanBodyFatNavy(sex, stature, t.neck, t.waist, t.hip);
  const measures: IAutoMovieHumanBodyMeasures = {
    stature,
    chestCircumference: t.chest,
    underbustCircumference: t.underbust,
    waistCircumference: t.waist,
    highHipCircumference: t.highHip,
    hipCircumference: t.hip,
    neckBaseCircumference: t.neckBase,
    neckCircumference: t.neck,
    bustPointWidth: t.bustSpan,
    backNeckToWaist: t.neckToWaist,
    acrossBackShoulderWidth:
      given.acrossBackShoulderWidth ??
      // Lower bound before the surface exists. Project the two segments
      // from the acromia to cervicale into the frontal plane. Curvature
      // and sagittal offsets can only increase their combined length.
      Math.hypot(biacromialBreadth, 2 * (cervicale - acromialHeight)),
    sideNeckToBustPoint: t.shoulderToApex,
    upperArmLength: t.upperArmLength,
    forearmLength: t.lowerArmLength,
    upperArmCircumference: t.bicep,
    // Pass-through; absent, the mid-arm girth, which keeps the arm's documented law (a flat upper arm from its port).
    axillaryArmCircumference: given.axillaryArmCircumference ?? t.bicep,
    elbowCircumference: t.elbow,
    forearmCircumference: t.forearm,
    wristCircumference: t.wrist,
    // ESTIMATE. The half axes a fifth of the way from radiale to stylion, as
    // shares of the forearm tape, are published (Perry et al. 2021, Front.
    // Robot. AI 8:576783, Table 3, supination, six subjects). Their tape lies
    // at the elbow crease; the largest relaxed forearm girth stands for it.
    forearmBreadth: given.forearmBreadth ?? 2 * 0.1749 * t.forearm,
    forearmDepth: given.forearmDepth ?? 2 * 0.1365 * t.forearm,
    wristSkinBreadth: wrist.breadth,
    wristDepth: wrist.depth,
    handCircumference: t.handCircumference,
    inseam: t.inseam,
    thighCircumference: t.thigh,
    lowerThighCircumference:
      given.lowerThighCircumference ??
      humanBodyPathsLowerThigh(k, stature, fat),
    kneeCircumference: t.knee,
    calfCircumference: t.calf,
    sex,
    biacromialBreadth,
    acromialHeight,
    cervicaleHeight: cervicale,
    sideNeckPointHeight:
      given.sideNeckPointHeight ??
      line(HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE, stature),
    suprasternaleHeight:
      given.suprasternaleHeight ??
      line(HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE, stature),
    axillaHeight:
      given.axillaHeight ?? line(HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE, stature),
    waistHeight: measuredWaistHeight ?? waistHeight(),
    chestBreadth: chest.breadth,
    chestDepth: chest.depth,
    waistBreadth: natural.breadth,
    waistDepth: natural.depth,
    hipBreadth: pelvis.breadth,
    buttockDepth: pelvis.depth,
    bideltoidBreadth:
      given.bideltoidBreadth ??
      line(HUMAN_BODY_BREADTHS_BIDELTOID_ON_CHEST, t.chest),
    bicristalBreadth:
      given.bicristalBreadth ??
      line(
        HUMAN_BODY_BREADTHS_BICRISTAL_ON_HIP_BREADTH,
        pelvis.breadth,
      ),
    elbowBreadth:
      given.elbowBreadth ?? line(HUMAN_BODY_ANATOMY_ELBOW_BREADTH_ON_FOREARM, t.forearm),
    wristBreadth: given.wristBreadth ?? line(HUMAN_BODY_ANATOMY_WRIST_BREADTH_ON_WRIST, t.wrist),
    kneeBreadth: given.kneeBreadth ?? line(HUMAN_BODY_ANATOMY_KNEE_BREADTH_ON_KNEE, t.knee),
    bimalleolarBreadth:
      given.bimalleolarBreadth ?? line(HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE, stature),
    ankleCircumference:
      given.ankleCircumference ?? line(HUMAN_BODY_ANATOMY_ANKLE_ON_CALF, t.calf),
    heelBreadth: given.heelBreadth ?? line(HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH, meanFoot().breadth),
    ballOfFootLength:
      given.ballOfFootLength ?? line(HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH, meanFoot().length),
    ballOfFootCircumference:
      given.ballOfFootCircumference ??
      line(HUMAN_BODY_PATHS_BALL_OF_FOOT_ON_FOOT_BREADTH, meanFoot().breadth),
    heelAnkleCircumference:
      given.heelAnkleCircumference ??
      line(HUMAN_BODY_PATHS_HEEL_ANKLE_ON_FOOT_LENGTH, meanFoot().length),
    instepLength:
      given.instepLength ??
      line(HUMAN_BODY_PATHS_INSTEP_ON_FOOT_LENGTH, meanFoot().length),
    glutealFurrowHeight:
      given.glutealFurrowHeight ??
      line(HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH, t.inseam + meanFoot().ankle),
    // Mid-patella height: ANSUR II's relation on stature, 0.276 S (women) and 0.278 S (men); the person's own reading when given.
    midpatellaHeight: given.midpatellaHeight ?? [0.276, 0.278][k]! * stature,
    // Calf height (ANSUR 1988 (29)): the maximum calf girth's level 22.4 % of the fibula below the fibular head (Shimura, Kubo and Nishida 2016), the head read at tibiale (ANSUR II OLS on stature: -103.6 + 0.3325 S women, -119.1 + 0.3344 S men) and the fibula's end at the lateral malleolus height; the person's own reading when given.
    calfHeight:
      given.calfHeight ??
      (1 - 0.224) * ([-103.6, -119.1][k]! + [0.3325, 0.3344][k]! * stature) +
        0.224 * meanFoot().ankle,
    crotchLength,
    posteriorCrotchLength:
      given.posteriorCrotchLength ??
      HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE[k] * crotchLength,
    kyphoticAngle: given.kyphoticAngle ?? HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE[k],
    lordoticAngle: given.lordoticAngle ?? HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE[k],
    craniovertebralAngle:
      given.craniovertebralAngle ?? HUMAN_BODY_ANATOMY_CRANIOVERTEBRAL_ANGLE,
    thumbBreadth:
      given.thumbBreadth ?? line(HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH, handBreadth()),
    bodyFatPercentage: fat,
  };
  return { params, measures, foot, sections };
}
