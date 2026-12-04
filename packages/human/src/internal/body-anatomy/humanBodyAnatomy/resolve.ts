import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { AutoMovieHumanSex, IAutoMovieAffineCoefficients, IAutoMovieHumanBodyAnatomy, IAutoMovieHumanBodyAnthropometry, IAutoMovieHumanBodyBox, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFootFrame, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieHumanBodyBox } from "../../../generation/AutoMovieHumanBodyBox";
import { AutoMovieHumanBodyBreadths } from "../../../generation/AutoMovieHumanBodyBreadths";
import { AutoMovieHumanBodyFat } from "../../../generation/AutoMovieHumanBodyFat";
import { AutoMovieHumanBodyPaths } from "../../../generation/AutoMovieHumanBodyPaths";
import { AutoMovieHumanFootConstruction } from "../../../generation/AutoMovieHumanFootConstruction";

import { sexOf } from "./sexOf";
import { BIACROMIAL_ON_STATURE } from "./BIACROMIAL_ON_STATURE";
import { ACROMIAL_HEIGHT_ON_STATURE } from "./ACROMIAL_HEIGHT_ON_STATURE";
import { CERVICALE_HEIGHT_ON_STATURE } from "./CERVICALE_HEIGHT_ON_STATURE";
import { SIDE_NECK_POINT_HEIGHT_ON_STATURE } from "./SIDE_NECK_POINT_HEIGHT_ON_STATURE";
import { SUPRASTERNALE_HEIGHT_ON_STATURE } from "./SUPRASTERNALE_HEIGHT_ON_STATURE";
import { TROCHANTERION_HEIGHT_ON_STATURE } from "./TROCHANTERION_HEIGHT_ON_STATURE";
import { WAIST_HEIGHT_SHARE } from "./WAIST_HEIGHT_SHARE";
import { AXILLA_HEIGHT_ON_STATURE } from "./AXILLA_HEIGHT_ON_STATURE";
import { CHEST_BREADTH_ON_CHEST } from "./CHEST_BREADTH_ON_CHEST";
import { ELBOW_BREADTH_ON_FOREARM } from "./ELBOW_BREADTH_ON_FOREARM";
import { WRIST_BREADTH_ON_WRIST } from "./WRIST_BREADTH_ON_WRIST";
import { KNEE_BREADTH_ON_KNEE } from "./KNEE_BREADTH_ON_KNEE";
import { BIMALLEOLAR_ON_STATURE } from "./BIMALLEOLAR_ON_STATURE";
import { ANKLE_ON_CALF } from "./ANKLE_ON_CALF";
import { HEEL_ON_FOOT_BREADTH } from "./HEEL_ON_FOOT_BREADTH";
import { BALL_OF_FOOT_ON_FOOT_LENGTH } from "./BALL_OF_FOOT_ON_FOOT_LENGTH";
import { GLUTEAL_FURROW_ON_CROTCH } from "./GLUTEAL_FURROW_ON_CROTCH";
import { HAND_BREADTH_ON_HAND_CIRCUMFERENCE } from "./HAND_BREADTH_ON_HAND_CIRCUMFERENCE";
import { THUMB_ON_HAND_BREADTH } from "./THUMB_ON_HAND_BREADTH";
import { KYPHOTIC_ANGLE } from "./KYPHOTIC_ANGLE";
import { LORDOTIC_ANGLE } from "./LORDOTIC_ANGLE";
import { STATURE } from "./STATURE";
import { ACROSS_BACK_OVER_BIACROMIAL } from "./ACROSS_BACK_OVER_BIACROMIAL";
import { TAPE_ON_STATURE } from "./TAPE_ON_STATURE";
import { TAPE_FIELD } from "./TAPE_FIELD";

export function resolve(
  params: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyMeasures {
  const given: IAutoMovieHumanBodyAnatomy = params.body.anatomy;
  const sex: AutoMovieHumanSex = sexOf(params);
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
  const stature: number = given.stature ?? STATURE[k];

  // A tape or length is the person's, else its survey line on stature; the
  // top hip girth, which no survey takes, lies at ISO 8559-1 5.3.12's level
  // midway between the waist and hip levels and takes the girths' mean.
  function tape(name: IAutoMovieHumanBodyAnthropometry.TapeControl): number {
    return given[TAPE_FIELD[name]] ?? line(TAPE_ON_STATURE[name], stature);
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
      AutoMovieHumanBodyBox.FIELDS[level];
    return AutoMovieHumanBodyBox.place(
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
    CHEST_BREADTH_ON_CHEST,
    AutoMovieHumanBodyBreadths.CHEST_DEPTH_ON_CHEST,
  );
  const natural: IResolveNatural = box(
    "waist",
    "waist",
    AutoMovieHumanBodyBreadths.WAIST_BREADTH_ON_WAIST,
    AutoMovieHumanBodyBreadths.WAIST_DEPTH_ON_WAIST,
  );
  const pelvis: IResolvePelvis = box(
    "hip",
    "hip",
    AutoMovieHumanBodyBreadths.HIP_BREADTH_ON_HIP,
    AutoMovieHumanBodyBreadths.BUTTOCK_DEPTH_ON_HIP,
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
    given.biacromialBreadth ?? line(BIACROMIAL_ON_STATURE, stature);

  // The natural waist stands at its surveyed share of the span from
  // trochanterion (on stature) to the person's cervicale.
  function waistHeight(): number {
    const cervicale: number =
      given.cervicaleHeight ?? line(CERVICALE_HEIGHT_ON_STATURE, stature);
    const trochanterion: number = line(
      TROCHANTERION_HEIGHT_ON_STATURE,
      stature,
    );
    return (
      trochanterion + WAIST_HEIGHT_SHARE[k] * (cervicale - trochanterion)
    );
  }

  // The crotch by ISO 8559-1 5.7.6: the inside leg over the outer ankle
  // point, as the leg's construction places it.
  const feet: NonNullable<IAutoMovieHumanParameters["extremities"]>["feet"] =
    params.extremities?.feet;
  const expected: IAutoMovieHumanFootFrame.IDimensions =
    AutoMovieHumanFootConstruction.expected(stature, k === 0 ? 1 : -1, 1);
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
      ? line(HAND_BREADTH_ON_HAND_CIRCUMFERENCE, t.handCircumference)
      : (hands.left.handBreadth + hands.right.handBreadth) / 2;
  const crotchLength: number =
    given.crotchLength ??
    (given.posteriorCrotchLength === undefined
      ? line(AutoMovieHumanBodyPaths.CROTCH_ON_HIP, t.hip)
      : given.posteriorCrotchLength /
        AutoMovieHumanBodyPaths.POSTERIOR_CROTCH_SHARE[k]);
  const fat: number =
    given.bodyFatPercentage ??
    AutoMovieHumanBodyFat.navy(sex, stature, t.neck, t.waist, t.hip);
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
      ACROSS_BACK_OVER_BIACROMIAL * biacromialBreadth,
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
      AutoMovieHumanBodyPaths.lowerThigh(k, stature, fat),
    kneeCircumference: t.knee,
    calfCircumference: t.calf,
    sex,
    biacromialBreadth,
    acromialHeight:
      given.acromialHeight ?? line(ACROMIAL_HEIGHT_ON_STATURE, stature),
    cervicaleHeight:
      given.cervicaleHeight ?? line(CERVICALE_HEIGHT_ON_STATURE, stature),
    sideNeckPointHeight:
      given.sideNeckPointHeight ??
      line(SIDE_NECK_POINT_HEIGHT_ON_STATURE, stature),
    suprasternaleHeight:
      given.suprasternaleHeight ??
      line(SUPRASTERNALE_HEIGHT_ON_STATURE, stature),
    axillaHeight:
      given.axillaHeight ?? line(AXILLA_HEIGHT_ON_STATURE, stature),
    waistHeight: given.waistHeight ?? waistHeight(),
    chestBreadth: chest.breadth,
    chestDepth: chest.depth,
    waistBreadth: natural.breadth,
    waistDepth: natural.depth,
    hipBreadth: pelvis.breadth,
    buttockDepth: pelvis.depth,
    bideltoidBreadth:
      given.bideltoidBreadth ??
      line(AutoMovieHumanBodyBreadths.BIDELTOID_ON_CHEST, t.chest),
    bicristalBreadth:
      given.bicristalBreadth ??
      line(
        AutoMovieHumanBodyBreadths.BICRISTAL_ON_HIP_BREADTH,
        pelvis.breadth,
      ),
    elbowBreadth:
      given.elbowBreadth ?? line(ELBOW_BREADTH_ON_FOREARM, t.forearm),
    wristBreadth: given.wristBreadth ?? line(WRIST_BREADTH_ON_WRIST, t.wrist),
    kneeBreadth: given.kneeBreadth ?? line(KNEE_BREADTH_ON_KNEE, t.knee),
    bimalleolarBreadth:
      given.bimalleolarBreadth ?? line(BIMALLEOLAR_ON_STATURE, stature),
    ankleCircumference:
      given.ankleCircumference ?? line(ANKLE_ON_CALF, t.calf),
    heelBreadth: given.heelBreadth ?? line(HEEL_ON_FOOT_BREADTH, footBreadth),
    ballOfFootLength:
      given.ballOfFootLength ?? line(BALL_OF_FOOT_ON_FOOT_LENGTH, footLength),
    ballOfFootCircumference:
      given.ballOfFootCircumference ??
      line(AutoMovieHumanBodyPaths.BALL_OF_FOOT_ON_FOOT_BREADTH, footBreadth),
    heelAnkleCircumference:
      given.heelAnkleCircumference ??
      line(AutoMovieHumanBodyPaths.HEEL_ANKLE_ON_FOOT_LENGTH, footLength),
    instepLength:
      given.instepLength ??
      line(AutoMovieHumanBodyPaths.INSTEP_ON_FOOT_LENGTH, footLength),
    glutealFurrowHeight:
      given.glutealFurrowHeight ??
      line(GLUTEAL_FURROW_ON_CROTCH, t.inseam + ankle),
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
      AutoMovieHumanBodyPaths.POSTERIOR_CROTCH_SHARE[k] * crotchLength,
    kyphoticAngle: given.kyphoticAngle ?? KYPHOTIC_ANGLE[k],
    lordoticAngle: given.lordoticAngle ?? LORDOTIC_ANGLE[k],
    thumbBreadth:
      given.thumbBreadth ?? line(THUMB_ON_HAND_BREADTH, handBreadth),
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

/*
 * Perry et al. 2021's fitted wrist circularity at stylion (x = 1 of radiale-stylion), the polynomial 1.4204 - 3.1362 + 1.8798 + 0.5104.
 */
const WRIST_CIRCULARITY: number = 1.4204 - 3.1362 + 1.8798 + 0.5104;
