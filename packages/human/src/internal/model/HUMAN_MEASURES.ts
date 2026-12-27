import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { IHumanMeasure } from "./IHumanMeasure";

/**
 * Every measure of a person. A new measure is one row here.
 *
 * Joints and segments follow Winter, Biomechanics and Motor Control of Human
 * Movement, 4th ed., ch. 4. A radius is that of the circle whose circumference
 * is the girth in the person's measures. It is not cut from the drawn body.
 */
export const HUMAN_MEASURES = {
  stature: { type: "tape", field: "stature", reading: "length" },
  mass: { type: "mass" },
  hipHeight: {
    type: "joint",
    paths: [["leftUpperLeg"], ["rightUpperLeg"]],
    reading: "height",
  },
  hipHalfWidth: {
    type: "joint",
    paths: [["leftUpperLeg", "rightUpperLeg"]],
    reading: "half",
  },
  waistHeight: { type: "joint", paths: [["spine"]], reading: "height" },
  chestHeight: { type: "joint", paths: [["chest"]], reading: "height" },
  neckHeight: { type: "joint", paths: [["neck"]], reading: "height" },
  neckRadius: { type: "tape", field: "neckCircumference", reading: "radius" },
  headHeight: { type: "joint", paths: [["head"]], reading: "height" },
  eyeHeight: {
    type: "joint",
    paths: [["leftEye"], ["rightEye"]],
    reading: "height",
  },
  headRadius: { type: "head", field: "circumference", reading: "radius" },
  shoulderHeight: {
    type: "joint",
    paths: [["leftUpperArm"], ["rightUpperArm"]],
    reading: "height",
  },
  shoulderHalfWidth: {
    type: "joint",
    paths: [["leftUpperArm", "rightUpperArm"]],
    reading: "half",
  },
  upperArm: {
    type: "joint",
    reading: "length",
    paths: [
      ["leftUpperArm", "leftLowerArm"],
      ["rightUpperArm", "rightLowerArm"],
    ],
  },
  forearm: {
    type: "joint",
    reading: "length",
    paths: [
      ["leftLowerArm", "leftHand"],
      ["rightLowerArm", "rightHand"],
    ],
  },
  hand: {
    type: "joint",
    reading: "length",
    tip: true,
    paths: [
      ["leftHand", "leftMiddleDistal"],
      ["rightHand", "rightMiddleDistal"],
    ],
  },
  thigh: {
    type: "joint",
    reading: "length",
    paths: [
      ["leftUpperLeg", "leftLowerLeg"],
      ["rightUpperLeg", "rightLowerLeg"],
    ],
  },
  shank: {
    type: "joint",
    reading: "length",
    paths: [
      ["leftLowerLeg", "leftFoot"],
      ["rightLowerLeg", "rightFoot"],
    ],
  },
  ankleHeight: {
    type: "joint",
    paths: [["leftFoot"], ["rightFoot"]],
    reading: "height",
  },
  footLength: {
    type: "pair",
    part: "feet",
    field: "footLength",
    reading: "length",
  },
  heel: { type: "pair", part: "feet", field: "footLength", reading: "ankle" },
  footBreadth: {
    type: "pair",
    part: "feet",
    field: "footBreadth",
    reading: "length",
  },
  handBreadth: {
    type: "pair",
    part: "hands",
    field: "handBreadth",
    reading: "length",
  },
  chestDepth: { type: "tape", field: "chestDepth", reading: "length" },
  chestBreadth: { type: "tape", field: "chestBreadth", reading: "length" },
  upperArmRadius: {
    type: "tape",
    field: "axillaryArmCircumference",
    reading: "radius",
  },
  forearmRadius: {
    type: "tape",
    field: "forearmCircumference",
    reading: "radius",
  },
  thighRadius: { type: "tape", field: "thighCircumference", reading: "radius" },
  shankRadius: { type: "tape", field: "calfCircumference", reading: "radius" },
} as const satisfies Record<keyof IAutoMovieBodyMeasure, IHumanMeasure>;
