import type { IHumanLegStrength } from "./IHumanLegStrength";

/**
 * Greatest active torques of hip, knee and ankle over angle and speed.
 *
 * Seven women and seven men of 18 to 25 years pushed against a dynamometer with the right
 * leg. All were active two to four times a week. They held six angles over their whole
 * range and then moved at two set speeds. The passive torque of the tissues is taken away.
 *
 * The study fitted `share * mass * height * 9.81 * cos(width * (angle - best))` for a held
 * joint, times a hyperbola of the speed that is 3/4 at `threeQuarters` and 1/2 at `half`.
 * For braking it takes the hyperbola at the same speed times `1 + braking * speed`. All
 * angles are radians from the anatomic pose, and bending is positive.
 *
 * @reference Anderson, Madigan and Nussbaum, "Maximum voluntary joint torque as a function
 *   of joint angle and angular velocity", Journal of Biomechanics 40(14), 2007, 3105-3113,
 *   equation 9 and Table 3, PMC6820133.
 * @reference RBDL (zlib), `addons/muscle/Millard2016TorqueMuscle.cc` at 7dfbd4b1e8ce holds
 *   the same rows for these ages.
 */
export const HUMAN_LEG_STRENGTH = {
  hipExtension: {
    male: {
      share: 0.161,
      width: 0.958,
      best: 0.932,
      threeQuarters: 1.578,
      half: 3.19,
      braking: 0.242,
    },
    female: {
      share: 0.181,
      width: 0.697,
      best: 1.242,
      threeQuarters: 1.567,
      half: 3.164,
      braking: 0.164,
    },
  },
  hipFlexion: {
    male: {
      share: 0.113,
      width: 0.738,
      best: -0.214,
      threeQuarters: 2.095,
      half: 4.267,
      braking: 0.218,
    },
    female: {
      share: 0.127,
      width: 0.65,
      best: -0.35,
      threeQuarters: 2.136,
      half: 4.349,
      braking: 0.156,
    },
  },
  kneeExtension: {
    male: {
      share: 0.163,
      width: 1.258,
      best: 1.133,
      threeQuarters: 1.517,
      half: 3.952,
      braking: 0.095,
    },
    female: {
      share: 0.159,
      width: 1.187,
      best: 1.274,
      threeQuarters: 1.393,
      half: 3.623,
      braking: 0.173,
    },
  },
  kneeFlexion: {
    male: {
      share: 0.087,
      width: 0.869,
      best: 0.522,
      threeQuarters: 2.008,
      half: 5.233,
      braking: 0.304,
    },
    female: {
      share: 0.080,
      width: 0.873,
      best: 0.635,
      threeQuarters: 1.698,
      half: 4.412,
      braking: 0.175,
    },
  },
  anklePlantarflexion: {
    male: {
      share: 0.095,
      width: 1.391,
      best: 0.408,
      threeQuarters: 0.987,
      half: 3.558,
      braking: 0.295,
    },
    female: {
      share: 0.104,
      width: 1.399,
      best: 0.424,
      threeQuarters: 0.862,
      half: 3.109,
      braking: 0.189,
    },
  },
  ankleDorsiflexion: {
    male: {
      share: 0.033,
      width: 1.51,
      best: -0.187,
      threeQuarters: 0.699,
      half: 1.94,
      braking: 0.828,
    },
    female: {
      share: 0.027,
      width: 1.079,
      best: -0.302,
      threeQuarters: 0.864,
      half: 2.399,
      braking: 0.771,
    },
  },
} as const satisfies Readonly<Record<string, IHumanLegStrength>>;
