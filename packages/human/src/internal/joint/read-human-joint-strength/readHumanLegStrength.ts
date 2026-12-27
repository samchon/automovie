import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieRigStrength,
} from "@automovie/interface";

import { HUMAN_LEG_STRENGTH } from "./HUMAN_LEG_STRENGTH";
import type { IHumanJointStrengthPerson } from "./IHumanJointStrengthPerson";
import type { IHumanLegStrength } from "./IHumanLegStrength";
import { humanLegAges } from "./humanLegAges";

/**
 * Tabulate what a person can exert in one motion of the leg, over the clinical angle in
 * degrees and the speed in degrees per second, by the measured age group nearest to them.
 *
 * The angles are those at which the study fitted its law, over the mean range of its
 * people. The speeds end at the greatest one that a motor held there, forward and in
 * braking. Beyond both, the last factor holds: the law falls to nothing only by its shape,
 * and nobody measured that.
 */
export function readHumanLegStrength(
  { male, height, mass, age }: IHumanJointStrengthPerson,
  motion: keyof typeof HUMAN_LEG_STRENGTH,
): IAutoMovieRigStrength.IDirection {
  const law: IHumanLegStrength.ILaw = HUMAN_LEG_STRENGTH[motion][male
    ? "male"
    : "female"][humanLegAges(age).group];
  const { from, to, count, speed } = MEASURED[motion];
  return {
    most: height * mass * GRAVITY * law.share,
    byValue: Array.from({ length: count }, (_, index): IAutoMovieRigFactor => {
      const angle: number = from + (to - from) * index / (count - 1);
      return {
        at: angle * DEGREES,
        factor: Math.max(
          0,
          AutoMovieGeometryMath.cos(law.width * (angle - law.best)),
        ),
      };
    }),
    bySpeed: [-2, -1, 0, 1, 2, 3, 4].map((step): IAutoMovieRigFactor => {
      const at: number = step * speed / 2;
      return { at, factor: speedFactor(law, at / DEGREES) };
    }),
  };
}

/** The share of the held torque that is left at a speed, which is negative in braking. */
function speedFactor(
  { threeQuarters, half, braking }: IHumanLegStrength.ILaw,
  speed: number,
): number {
  const fast: number = Math.abs(speed);
  const product: number = 2 * threeQuarters * half;
  const driving: number = (product +
    fast * (half -
    3 * threeQuarters)) /
    (product +
    fast * (2 * half -
    4 * threeQuarters));
  return speed < 0 ? driving * (1 + braking * fast) : driving;
}

/** Metres per second squared, as the study counts body weight. */
const GRAVITY: number = 9.81;

const DEGREES: number = 180 / Math.PI;

/** Range in radians, number of angles, and the lower of both set speeds in degrees per second. */
const HIP = { from: -0.5, to: 1.3, count: 10, speed: 60 };
const KNEE = { from: 0, to: 1.8, count: 10, speed: 75 };
const ANKLE = { from: -0.6, to: 0.5, count: 8, speed: 60 };

/** What the study measured each motion over. */
const MEASURED: Readonly<Record<keyof typeof HUMAN_LEG_STRENGTH, typeof HIP>> = {
  hipFlexion: HIP,
  hipExtension: HIP,
  kneeFlexion: KNEE,
  kneeExtension: KNEE,
  ankleDorsiflexion: ANKLE,
  anklePlantarflexion: ANKLE,
};
