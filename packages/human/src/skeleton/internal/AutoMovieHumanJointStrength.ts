import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * The strength the canonical Human's joints have: a person's peak joint torques
 * by sex, height and mass at the stated adult age.
 */
export namespace AutoMovieHumanJointStrength {
  /**
   * Adult reference age in years for the stock torque regressions. The model
   * fixes this age at 40 across performers.
   */
  export const AGE: number = 40;

  /**
   * Inputs to the adult stock joint-strength model. The profile uses the
   * person's sex to select the regression coefficients and supplies stature in
   * metres and mass in kilograms. Use the same body's mass for segment
   * distribution and strength when building a profile.
   */
  export interface IPerson {
    /**
     * Selects the male regression when true and the female regression when
     * false. The hip torque measurements that scale with mass share their
     * coefficient across both branches.
     */
    male: boolean;
    /** Stature in metres for the torque regressions that use height. */
    height: number;
    /**
     * Body mass in kilograms for the regression terms and the per-kilogram hip
     * torque values.
     */
    mass: number;
  }

  /**
   * Read the measured strength model for one clinical joint channel. Both
   * directions return torque magnitudes in newton-metres. Sided bones share the
   * same coefficient rows for their anatomical segment.
   *
   * @param person Sex branch, stature in metres and body mass in kilograms.
   * @param bone The humanoid bone that the joint moves.
   * @param channel The clinical flexion, abduction or twist channel.
   * @returns Peak magnitudes toward the clinical maximum and minimum, or
   *   undefined when the sources offer no model for this bone and channel.
   */
  export function of(
    person: IPerson,
    bone: AutoMovieHumanoidBone,
    channel: "flexion" | "abduction" | "twist",
  ): IOfResult | undefined {
    const motions: [string, string] | undefined =
      COVERED[bone.replace(/^(left|right)/, "")]?.[channel];
    if (motions === undefined) return undefined;
    function torque(name: string): number {
      const share: number | undefined = MCNABB[name];
      if (share !== undefined) return share * person.mass;
      const [intercept, age, height, mass] = person.male
        ? HARBO[name]!.male
        : HARBO[name]!.female;
      return Math.max(
        0,
        intercept + age * AGE + height * person.height + mass * person.mass,
      );
    }
    return { toMaximum: torque(motions[0]), toMinimum: torque(motions[1]) };
  }

  /** The result of `of`. */
  export interface IOfResult {
    toMaximum: number;
    toMinimum: number;
  }
}

/*
 * Peak joint torque models of Harbo, Brincks and Andersen (2012), "Maximal
 * isokinetic and isometric muscle strength of major muscle groups related to
 * age, body mass, height, and sex in 178 healthy subjects", Eur J Appl Physiol
 * 112:267-275, Tables 1 and 2: torque (N m) = intercept + b1 age (y) + b2
 * height (m) + b3 mass (kg). The paper's "ankle flexion" is plantar flexion and
 * its "ankle extension" dorsiflexion. An isometric model, measured at the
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
  // Isometric.
  hipFlexion: {
    male: [37.6, -0.72, 36, 1.12],
    female: [-72.4, -0.2, 78, 0.89],
  },
  // Isokinetic only.
  hipExtension: {
    male: [-49.8, -0.97, 103, 1.14],
    female: [-108.7, -0.87, 147, 0.5],
  },
  // Isokinetic only.
  kneeFlexion: {
    male: [-90.8, -0.49, 80, 0.82],
    female: [-40.2, -0.48, 57, 0.46],
  },
  // Isometric.
  kneeExtension: {
    male: [-107.9, -1.4, 158, 1.75],
    female: [-201.0, -0.96, 216, 0.88],
  },
  // Isometric ("ankle extension").
  ankleDorsiflexion: {
    male: [-88.9, -0.04, 68, 0.16],
    female: [-37.8, -0.04, 35, 0.16],
  },
  // Isokinetic only ("ankle flexion").
  anklePlantarflexion: {
    male: [97.7, -0.72, 4, 0.52],
    female: [33.2, -0.68, 24, 0.59],
  },
};

/*
 * Peak isometric hip torques per kilogram of body mass, N m/kg, for the motions
 * Harbo et al. did not measure: McNabb, Sanchez, Selfe, Reeves and Callaghan
 * (2024), "Handheld dynamometry: Validity and reliability of measuring hip
 * joint rate of torque development and peak torque", PLoS ONE
 * 19(8):e0308956, Table 5, session 1 means: 30 healthy adults, 13 of them
 * men, aged 30 +- 8 years and 70.6 +- 11.8 kg, belt-stabilised. The cohort
 * pools both sexes and gives no age or stature term, so a person's torque is
 * the cohort mean times body mass whatever the sex, at the cohort's age
 * rather than `AGE`.
 */
const MCNABB: Readonly<Record<string, number>> = {
  hipAbduction: 1.29,
  hipAdduction: 1.08,
  hipInternalRotation: 0.72,
  hipExternalRotation: 0.66,
};

/*
 * The clinical channels the models cover, by the bone the joint moves: the
 * motion toward the channel's clinical maximum, then toward its minimum. The
 * rig's clinical signs (`AutoMovieEngineDefaultHumanoidRom`, `AutoMovieEngineHumanoidRestFrame`) put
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

/*
 * A sex-specific peak-torque regression: intercept, age, height and mass
 * coefficients.
 */
type Model = readonly [number, number, number, number];

/*
 * One motion's male and female models.
 */
interface IMotion {
  /*
   * Men.
   */
  male: Model;
  /*
   * Women.
   */
  female: Model;
}
