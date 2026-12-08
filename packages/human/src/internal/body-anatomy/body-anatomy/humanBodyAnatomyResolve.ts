import { AutoMovieEngineGeometry } from "@automovie/engine";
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

import { humanFootConstructionExpected } from "../../foot/foot-construction/humanFootConstructionExpected";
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
import { HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL } from "./HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL";
import { HUMAN_BODY_ANATOMY_ANKLE_ON_CALF } from "./HUMAN_BODY_ANATOMY_ANKLE_ON_CALF";
import { HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH } from "./HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH";
import { HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE } from "./HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE";
import { HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE } from "./HUMAN_BODY_ANATOMY_BIMALLEOLAR_ON_STATURE";
import { HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE } from "./HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE";
import { HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST } from "./HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST";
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
import { humanBodyAnatomySexOf } from "./humanBodyAnatomySexOf";

/**
 * Every body measure of a person under its published name, supplied or
 * derived. A tape or length left unknown takes its survey line on the
 * person's stature and sex, and an unknown stature the sex's survey mean.
 *
 * @param params Public input.
 * @returns The person's measures, world millimetres and percent.
 */
export function humanBodyAnatomyResolve(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyMeasures {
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
  // top hip girth, which no survey takes, lies at ISO 8559-1 5.3.12's level
  // midway between the waist and hip levels and takes the girths' mean.
  function tape(name: IAutoMovieHumanBodyAnthropometry.TapeControl): number {
    return given[HUMAN_BODY_ANATOMY_TAPE_FIELD[name]] ?? line(HUMAN_BODY_ANATOMY_TAPE_ON_STATURE[name], stature);
  }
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
  ): IResolveBoxResult {
    const fields: IAutoMovieHumanBodyBox.IFields =
      HUMAN_BODY_BOX_FIELDS[level];
    return humanBodyBoxPlace(
      {
        breadth: given[fields.breadth],
        depth: given[fields.depth],
        girth: given[fields.girth],
      },
      tape(control),
      (g: number): number => line(breadth, g),
      (g: number): number => line(depth, g),
    );
  }
  const chest: IResolveChest = box(
    "chest",
    "chest",
    HUMAN_BODY_ANATOMY_CHEST_BREADTH_ON_CHEST,
    HUMAN_BODY_BREADTHS_CHEST_DEPTH_ON_CHEST,
  );
  const natural: IResolveNatural = box(
    "waist",
    "waist",
    HUMAN_BODY_BREADTHS_WAIST_BREADTH_ON_WAIST,
    HUMAN_BODY_BREADTHS_WAIST_DEPTH_ON_WAIST,
  );
  const pelvis: IResolvePelvis = box(
    "hip",
    "hip",
    HUMAN_BODY_BREADTHS_HIP_BREADTH_ON_HIP,
    HUMAN_BODY_BREADTHS_BUTTOCK_DEPTH_ON_HIP,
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
    wrist: tape("wrist"),
    handCircumference: tape("handCircumference"),
    inseam: tape("inseam"),
    thigh: tape("thigh"),
    knee: tape("knee"),
    calf: tape("calf"),
  };
  const biacromialBreadth: number =
    given.biacromialBreadth ?? line(HUMAN_BODY_ANATOMY_BIACROMIAL_ON_STATURE, stature);

  // The natural waist stands at its surveyed share of the span from
  // trochanterion (on stature) to the person's cervicale.
  function waistHeight(): number {
    const cervicale: number =
      given.cervicaleHeight ?? line(HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE, stature);
    const trochanterion: number = line(
      HUMAN_BODY_ANATOMY_TROCHANTERION_HEIGHT_ON_STATURE,
      stature,
    );
    return (
      trochanterion + HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE[k] * (cervicale - trochanterion)
    );
  }

  // The crotch by ISO 8559-1 5.7.6: the inside leg over the outer ankle
  // point, as the leg's construction places it.
  const feet: NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"] =
    params.extremities?.feet;
  const expected: IAutoMovieHumanFootFrame.IDimensions =
    humanFootConstructionExpected(stature, k === 0 ? 1 : -1, 1);
  const ankle: number =
    feet === undefined
      ? expected.ankle
      : (feet.left.ankleHeight + feet.right.ankleHeight) / 2;
  const footBreadth: number =
    feet === undefined
      ? expected.breadth
      : (feet.left.footBreadth + feet.right.footBreadth) / 2;
  const footLength: number =
    feet === undefined
      ? expected.length
      : (feet.left.footLength + feet.right.footLength) / 2;
  const hands: NonNullable<
    IAutoMovieHumanParameters["extremities"]
  >["hands"] = params.extremities?.hands;
  const handBreadth: number =
    hands === undefined
      ? line(
          HUMAN_BODY_ANATOMY_HAND_BREADTH_ON_HAND_CIRCUMFERENCE,
          t.handCircumference,
        )
      : (hands.left.handBreadth + hands.right.handBreadth) / 2;
  const crotchLength: number =
    given.crotchLength ??
    (given.posteriorCrotchLength === undefined
      ? line(HUMAN_BODY_PATHS_CROTCH_ON_HIP, t.hip)
      : given.posteriorCrotchLength /
        HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE[k]);
  const fat: number =
    given.bodyFatPercentage ??
    humanBodyFatNavy(sex, stature, t.neck, t.waist, t.hip);
  return {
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
      HUMAN_BODY_ANATOMY_ACROSS_BACK_OVER_BIACROMIAL * biacromialBreadth,
    sideNeckToBustPoint: t.shoulderToApex,
    upperArmLength: t.upperArmLength,
    forearmLength: t.lowerArmLength,
    upperArmCircumference: t.bicep,
    // Pass-through; absent, the mid-arm girth, which keeps the arm's documented law (a flat upper arm from its port).
    axillaryArmCircumference: given.axillaryArmCircumference ?? t.bicep,
    elbowCircumference: t.elbow,
    forearmCircumference: t.forearm,
    wristCircumference: t.wrist,
    // Forearm and wrist skin calipers: the person's, else Perry et al. 2021's relations to the same girths (supination CS2 at 0.2 RS: semi-axes 0.1749 and 0.1365 of the forearm girth; at stylion the ellipse of the wrist girth with circularity 0.674 by Ramanujan's perimeter).
    forearmBreadth: given.forearmBreadth ?? 2 * 0.1749 * t.forearm,
    forearmDepth: given.forearmDepth ?? 2 * 0.1365 * t.forearm,
    wristSkinBreadth:
      given.wristSkinBreadth ??
      (2 * t.wrist) /
        AutoMovieEngineGeometry.ellipsePerimeterRamanujan1(
          1,
          WRIST_CIRCULARITY,
        ),
    wristDepth:
      given.wristDepth ??
      (2 * WRIST_CIRCULARITY * t.wrist) /
        AutoMovieEngineGeometry.ellipsePerimeterRamanujan1(
          1,
          WRIST_CIRCULARITY,
        ),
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
    acromialHeight:
      given.acromialHeight ?? line(HUMAN_BODY_ANATOMY_ACROMIAL_HEIGHT_ON_STATURE, stature),
    cervicaleHeight:
      given.cervicaleHeight ?? line(HUMAN_BODY_ANATOMY_CERVICALE_HEIGHT_ON_STATURE, stature),
    sideNeckPointHeight:
      given.sideNeckPointHeight ??
      line(HUMAN_BODY_ANATOMY_SIDE_NECK_POINT_HEIGHT_ON_STATURE, stature),
    suprasternaleHeight:
      given.suprasternaleHeight ??
      line(HUMAN_BODY_ANATOMY_SUPRASTERNALE_HEIGHT_ON_STATURE, stature),
    axillaHeight:
      given.axillaHeight ?? line(HUMAN_BODY_ANATOMY_AXILLA_HEIGHT_ON_STATURE, stature),
    waistHeight: given.waistHeight ?? waistHeight(),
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
    heelBreadth: given.heelBreadth ?? line(HUMAN_BODY_ANATOMY_HEEL_ON_FOOT_BREADTH, footBreadth),
    ballOfFootLength:
      given.ballOfFootLength ?? line(HUMAN_BODY_ANATOMY_BALL_OF_FOOT_ON_FOOT_LENGTH, footLength),
    ballOfFootCircumference:
      given.ballOfFootCircumference ??
      line(HUMAN_BODY_PATHS_BALL_OF_FOOT_ON_FOOT_BREADTH, footBreadth),
    heelAnkleCircumference:
      given.heelAnkleCircumference ??
      line(HUMAN_BODY_PATHS_HEEL_ANKLE_ON_FOOT_LENGTH, footLength),
    instepLength:
      given.instepLength ??
      line(HUMAN_BODY_PATHS_INSTEP_ON_FOOT_LENGTH, footLength),
    glutealFurrowHeight:
      given.glutealFurrowHeight ??
      line(HUMAN_BODY_ANATOMY_GLUTEAL_FURROW_ON_CROTCH, t.inseam + ankle),
    // Mid-patella height: ANSUR II's relation on stature, 0.276 S (women) and 0.278 S (men); the person's own reading when given.
    midpatellaHeight: given.midpatellaHeight ?? [0.276, 0.278][k]! * stature,
    // Calf height (ANSUR 1988 (29)): the maximum calf girth's level 22.4 % of the fibula below the fibular head (Shimura, Kubo and Nishida 2016), the head read at tibiale (ANSUR II OLS on stature: -103.6 + 0.3325 S women, -119.1 + 0.3344 S men) and the fibula's end at the lateral malleolus height; the person's own reading when given.
    calfHeight:
      given.calfHeight ??
      (1 - 0.224) * ([-103.6, -119.1][k]! + [0.3325, 0.3344][k]! * stature) +
        0.224 * ankle,
    crotchLength,
    posteriorCrotchLength:
      given.posteriorCrotchLength ??
      HUMAN_BODY_PATHS_POSTERIOR_CROTCH_SHARE[k] * crotchLength,
    kyphoticAngle: given.kyphoticAngle ?? HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE[k],
    lordoticAngle: given.lordoticAngle ?? HUMAN_BODY_ANATOMY_LORDOTIC_ANGLE[k],
    thumbBreadth:
      given.thumbBreadth ?? line(HUMAN_BODY_ANATOMY_THUMB_ON_HAND_BREADTH, handBreadth),
    bodyFatPercentage: fat,
  };
}

interface IResolveBoxResult {
  breadth: number;
  depth: number;
  girth: number;
}

interface IResolveChest {
  breadth: number;
  depth: number;
  girth: number;
}

interface IResolveNatural {
  breadth: number;
  depth: number;
  girth: number;
}

interface IResolvePelvis {
  breadth: number;
  depth: number;
  girth: number;
}

/**
 * Perry et al. 2021's fitted wrist circularity at stylion (x = 1 of radiale-stylion), the polynomial 1.4204 - 3.1362 + 1.8798 + 0.5104.
 */
const WRIST_CIRCULARITY: number = 1.4204 - 3.1362 + 1.8798 + 0.5104;
