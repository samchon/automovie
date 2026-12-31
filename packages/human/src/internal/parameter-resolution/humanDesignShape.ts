import type {
  AutoMovieBodySide,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/body-anatomy/IHumanBodyDefinition";
import { HUMAN_EYE_GLOBE_MEAN } from "../head/eye-globe/HUMAN_EYE_GLOBE_MEAN";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRule } from "./IHumanParameterRule";
import type { humanDesignDimensions } from "./humanDesignDimensions";

/**
 * Project a sketch into ordinary construction inputs. Every change of scale
 * is local to an anatomical frame. The floor and crown stay fixed. Carry
 * the shoulder girdle with cervicale and preserve the waist's fraction
 * of the rise from crotch to cervicale.
 */
export function humanDesignShape(
  definition: IHumanBodyDefinition,
  neutral: IDimensions,
  lengths: IDimensions,
): IAutoMovieHumanParameters {
  const { params, measures } = definition;
  const { left, right } = lengths;
  const size: number = left.headHeight / params.head.height;
  const head: IAutoMovieHumanParameters["head"] = scale(
    params.head,
    HUMAN_PARAMETER_FIELDS.head.fields,
    size,
  );
  head.height = left.headHeight;
  head.faceHeight = left.faceHeight;
  head.faceWidth = left.faceWidth;
  head.mandibularWidth = left.jawWidth;
  head.face.nose.protrusion = left.noseProjection;
  if (size !== 1) {
    const globe = head.face.eyeGlobe ?? { left: {}, right: {} };
    for (const side of ["left", "right"] as const) {
      const eye = globe[side];
      if (eye.diameter === undefined && eye.axialLength === undefined)
        globe[side] =
          { ...eye, diameter: 2 * HUMAN_EYE_GLOBE_MEAN.radial * size };
    }
    head.face.eyeGlobe = globe;
  }
  for (const side of ["left", "right"] as const)
    head.face.eyePair[side].palpebralFissureHeight = lengths[side].eyeOpening;

  function limb(side: AutoMovieBodySide) {
    const values = lengths[side];
    const hand = definition.hand(side);
    const foot = definition.foot(side);
    const fingers = params.extremities?.hands?.[side];
    const factor: number = values.handLength / hand.length;
    const hands = {
      ...fingers,
      handLength: values.handLength,
      handBreadth: values.handBreadth,
      palmLength: hand.palm * factor,
      thumbLength: hand.thumb * factor,
    };
    for (
      const key of
      ["indexFingerLength", "ringFingerLength", "littleFingerLength"] as const
    )
      if (fingers?.[key] !== undefined) hands[key] = fingers[key] * factor;
    return {
      hands,
      feet: {
        footLength: values.footLength,
        footBreadth: values.footBreadth,
        ankleHeight: foot.ankle,
      },
      arms: {
        upperArmLength: values.upperArmLength,
        forearmLength: values.forearmLength,
      },
      legs: { inseam: values.inseam, midpatellaHeight: values.midpatellaHeight },
    };
  }
  const a = limb("left");
  const b = limb("right");
  const extremities: IAutoMovieHumanExtremityDimensions = {
    hands: { left: a.hands, right: b.hands },
    feet: { left: a.feet, right: b.feet },
    arms: { left: a.arms, right: b.arms },
    legs: { left: a.legs, right: b.legs },
  };
  const anatomy: IAutoMovieHumanBodyMeasures = { ...measures };
  for (
    const key of
    ["upperArmLength", "forearmLength", "inseam", "midpatellaHeight"] as const
  )
    if (left[key] !== neutral.left[key] || right[key] !== neutral.right[key])
      anatomy[key] = (left[key] + right[key]) / 2;
  const rise: number = ((left.inseam -
    neutral.left.inseam) +
    (right.inseam -
    neutral.right.inseam)) /
    2;
  const shift: number = rise + (left.trunkLength - neutral.left.trunkLength);
  for (const key of [
    "cervicaleHeight", "acromialHeight", "suprasternaleHeight", "sideNeckPointHeight", "axillaHeight",
  ] as const) anatomy[key] += shift;
  if (left.trunkLength !== neutral.left.trunkLength || rise !== 0) {
    const crotch: number = measures.cervicaleHeight - neutral.left.trunkLength;
    anatomy.waistHeight =
      crotch + rise + (measures.waistHeight -
      crotch) * left.trunkLength / neutral.left.trunkLength;
    anatomy.buttockHeight += rise;
    anatomy.glutealFurrowHeight += rise;
    anatomy.backNeckToWaist *= left.trunkLength / neutral.left.trunkLength;
  }
  anatomy.biacromialBreadth = left.shoulderBreadth;
  if (params.body.anatomy.bideltoidBreadth === undefined)
    anatomy.bideltoidBreadth += left.shoulderBreadth - measures.biacromialBreadth;
  anatomy.bicristalBreadth = left.pelvisBreadth;
  anatomy.hipBreadth += left.pelvisBreadth - measures.bicristalBreadth;
  return { ...params, body: { ...params.body, anatomy }, head, extremities };
}

type IDimensions = ReturnType<typeof humanDesignDimensions>;

/** The admission grammar separates millimetres from angles, counts and indices. */
function scale<T>(
  source: T,
  fields: Readonly<Record<string, IHumanParameterRule>>,
  factor: number,
): T {
  return Object.fromEntries(Object.entries(source as object).map((
    [key, value],
  ) => {
    const rule = fields[key]!;
    if (rule.type === "group") return [key, scale(value, rule.fields, factor)];
    if (rule.type === "measure" && !rule.unit)
      return [key, (value as number) * factor];
    return [key, value];
  })) as T;
}
