import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_LEG_STRENGTH } from "./HUMAN_LEG_STRENGTH";
import type { IHumanJointStrength } from "./IHumanJointStrength";
import type { IHumanJointStrengthPerson } from "./IHumanJointStrengthPerson";
import { humanLegAges } from "./humanLegAges";

/**
 * Read the measured strength model for one clinical joint channel. Both
 * directions return torque magnitudes in newton-metres. Sided bones share the
 * same coefficient rows for their anatomical segment. Without a stated age the
 * models of the arm take the mean age of the survey its other defaults come
 * from. Hip, knee and ankle bend by the held torque of `HUMAN_LEG_STRENGTH` at
 * the nearest measured age.
 *
 * @param person Sex branch, stature in metres, body mass in kilograms and age.
 * @param bone The humanoid bone that the joint moves.
 * @param channel The clinical flexion, abduction or twist channel.
 * @returns Peak magnitudes toward the clinical maximum and minimum, or
 *   undefined when the sources offer no model for this bone and channel.
 */
export function readHumanJointStrength(
  person: IHumanJointStrengthPerson,
  bone: AutoMovieHumanoidBone,
  channel: "flexion" | "abduction" | "twist",
): IHumanJointStrength | undefined {
  const motions: [string, string] | undefined =
    COVERED[bone.replace(/^(left|right)/, "")]?.[channel];
  if (motions === undefined) return undefined;
  function torque(name: string): number {
    const share: number | undefined = MCNABB[name];
    if (share !== undefined) return share * person.mass;
    if (isLegMotion(name))
      return HUMAN_LEG_STRENGTH[name][person.male ? "male" : "female"][humanLegAges(person.age).group].share *
        person.height *
        person.mass *
        9.81;
    const [intercept, age, height, mass] = person.male
      ? HARBO[name]!.male
      : HARBO[name]!.female;
    return Math.max(
      0,
      intercept +
        age * (person.age ?? HUMAN_BODY_ANATOMY_MEAN_AGE[person.male ? 1 : 0]) +
        height * person.height +
        mass * person.mass,
    );
  }
  return { toMaximum: torque(motions[0]), toMinimum: torque(motions[1]) };
}

/** Whether one study measured the motion over angle and speed. */
function isLegMotion(name: string): name is keyof typeof HUMAN_LEG_STRENGTH {
  return Object.hasOwn(HUMAN_LEG_STRENGTH, name);
}

/**
 * Peak joint torque models of the arm by Harbo, Brincks and Andersen (2012), "Maximal
 * isokinetic and isometric muscle strength of major muscle groups related to
 * age, body mass, height, and sex in 178 healthy subjects", Eur J Appl Physiol
 * 112:267-275, Tables 1 and 2: torque (N m) = intercept + b1 age (y) + b2
 * height (m) + b3 mass (kg). An isometric model, measured at the
 * neutral joint position, is used where the paper gives one; otherwise its
 * isokinetic one, which the paper reports no stronger than isometric except for
 * shoulder abduction in women and elbow flexion.
 */
const HARBO: Readonly<Record<string, IMotion>> = {
  // Isometric.
  shoulderAbduction: {
    male: [-30.8, -0.24, 36, 0.49],
    female: [-28.2, -0.21, 35, 0.29],
  },
  // Isokinetic only.
  shoulderAdduction: {
    male: [-72.9, -0.06, 72, 0.38],
    female: [-24.5, -0.15, 40, 0.18],
  },
  // Isometric.
  elbowFlexion: {
    male: [-23.8, -0.13, 22, 0.51],
    female: [6.9, -0.13, 9, 0.18],
  },
  // Isokinetic only.
  elbowExtension: {
    male: [-4.4, -0.07, 12, 0.42],
    female: [6.4, -0.1, 5, 0.27],
  },
  // Isometric.
  wristFlexion: {
    male: [-6.9, -0.07, 10, 0.21],
    female: [-22.2, -0.04, 23, 0.0],
  },
  // Isokinetic only.
  wristExtension: {
    male: [-11.1, -0.02, 12, 0.03],
    female: [-9.0, -0.01, 9, 0.01],
  },
};

/**
 * Peak isometric hip torques per kilogram of body mass, N m/kg, for the motions
 * Harbo et al. did not measure: McNabb, Sanchez, Selfe, Reeves and Callaghan
 * (2024), "Handheld dynamometry: Validity and reliability of measuring hip
 * joint rate of torque development and peak torque", PLoS ONE
 * 19(8):e0308956, Table 5, session 1 means: 30 healthy adults, 13 of them
 * men, aged 30 +- 8 years and 70.6 +- 11.8 kg, belt-stabilised. The cohort
 * pools both sexes and gives no age or stature term, so a person's torque is
 * the cohort mean times body mass whatever the sex, at the cohort's age
 * rather than the survey's.
 */
const MCNABB: Readonly<Record<string, number>> = {
  hipAbduction: 1.29,
  hipAdduction: 1.08,
  hipInternalRotation: 0.72,
  hipExternalRotation: 0.66,
};

/**
 * The clinical channels the models cover, by the bone the joint moves: the
 * motion toward the channel's clinical maximum, then toward its minimum. The
 * rig's clinical signs (`AutoMovieHumanDefaultHumanoidRom`, `AutoMovieHumanoidRestFrame`) put
 * flexion positive at the hip, knee and elbow, abduction positive at the hip
 * and shoulder, external rotation positive at the hip, dorsiflexion positive
 * at the ankle and extension positive at the wrist.
 */
const COVERED: Readonly<
  Record<
    string,
    Partial<Record<"flexion" | "abduction" | "twist", [string, string]>>
  >
> = {
  UpperLeg: {
    flexion: ["hipFlexion", "hipExtension"],
    abduction: ["hipAbduction", "hipAdduction"],
    twist: ["hipExternalRotation", "hipInternalRotation"],
  },
  LowerLeg: { flexion: ["kneeFlexion", "kneeExtension"] },
  Foot: { flexion: ["ankleDorsiflexion", "anklePlantarflexion"] },
  UpperArm: { abduction: ["shoulderAbduction", "shoulderAdduction"] },
  LowerArm: { flexion: ["elbowFlexion", "elbowExtension"] },
  Hand: { flexion: ["wristExtension", "wristFlexion"] },
};

/**
 * A sex-specific peak-torque regression: intercept, age, height and mass
 * coefficients.
 */
type Model = readonly [number, number, number, number];

/**
 * One motion's male and female models.
 */
interface IMotion {
  /**
   * Men.
   */
  male: Model;
  /**
   * Women.
   */
  female: Model;
}
