import type { IHumanLegStrength } from "./IHumanLegStrength";

/**
 * Greatest active torques of hip, knee and ankle over angle and speed, by sex and age.
 *
 * Active women and men of 18 to 25, of 55 to 65 and of more than 65 years pushed against a
 * dynamometer with the right leg. They held six angles over their whole range and then
 * moved at two set speeds. The passive torque of the tissues is taken away.
 *
 * The study fitted `share * mass * height * 9.81 * cos(width * (angle - best))` for a held
 * joint, times a hyperbola of the speed that is 3/4 at `threeQuarters` and 1/2 at `half`.
 * For braking it takes the hyperbola at the same speed times `1 + braking * speed`. All
 * angles are radians from the anatomic pose, and bending is positive.
 *
 * The plantar flexion of women over 65 has the share that the paper prints, 0.130. The
 * library below holds 0.125 there.
 *
 * @reference Anderson, Madigan and Nussbaum, "Maximum voluntary joint torque as a function
 *   of joint angle and angular velocity", Journal of Biomechanics 40(14), 2007, 3105-3113,
 *   equation 9 and Table 3, PMC6820133.
 * @reference RBDL (zlib), `addons/muscle/Millard2016TorqueMuscle.cc` at 7dfbd4b1e8ce holds
 *   the same rows.
 */
export const HUMAN_LEG_STRENGTH = {
  hipExtension: {
    male: {
      from18to25: law(0.161, 0.958, 0.932, 1.578, 3.19, 0.242),
      from55to65: law(0.171, 0.922, 1.176, 1.601, 3.236, 0.32),
      over65: law(0.144, 0.896, 1.125, 1.561, 3.152, 0.477),
    },
    female: {
      from18to25: law(0.181, 0.697, 1.242, 1.567, 3.164, 0.164),
      from55to65: law(0.14, 0.83, 1.241, 1.444, 2.919, 0.317),
      over65: law(0.138, 0.707, 1.542, 1.613, 3.256, 0.36),
    },
  },
  hipFlexion: {
    male: {
      from18to25: law(0.113, 0.738, -0.214, 2.095, 4.267, 0.218),
      from55to65: law(0.107, 0.712, -0.192, 2.038, 4.145, 0.206),
      over65: law(0.101, 0.762, -0.269, 1.875, 3.819, 0.296),
    },
    female: {
      from18to25: law(0.127, 0.65, -0.35, 2.136, 4.349, 0.156),
      from55to65: law(0.091, 0.812, -0.196, 2.145, 4.366, 0.186),
      over65: law(0.081, 0.625, -0.422, 2.084, 4.245, 0.196),
    },
  },
  kneeExtension: {
    male: {
      from18to25: law(0.163, 1.258, 1.133, 1.517, 3.952, 0.095),
      from55to65: law(0.156, 1.225, 1.173, 1.518, 3.954, 0.266),
      over65: law(0.137, 1.31, 1.067, 1.141, 3.152, 0.386),
    },
    female: {
      from18to25: law(0.159, 1.187, 1.274, 1.393, 3.623, 0.173),
      from55to65: law(0.128, 1.286, 1.141, 1.332, 3.469, 0.233),
      over65: law(0.124, 1.347, 1.14, 1.066, 2.855, 0.464),
    },
  },
  kneeFlexion: {
    male: {
      from18to25: law(0.087, 0.869, 0.522, 2.008, 5.233, 0.304),
      from55to65: law(0.081, 0.986, 0.523, 1.83, 4.777, 0.23),
      over65: law(0.069, 0.838, 0.437, 1.718, 4.476, 0.414),
    },
    female: {
      from18to25: law(0.08, 0.873, 0.635, 1.698, 4.412, 0.175),
      from55to65: law(0.06, 0.967, 0.402, 1.693, 4.41, 0.349),
      over65: law(0.06, 0.897, 0.445, 1.121, 2.922, 0.389),
    },
  },
  anklePlantarflexion: {
    male: {
      from18to25: law(0.095, 1.391, 0.408, 0.987, 3.558, 0.295),
      from55to65: law(0.114, 1.444, 0.551, 0.593, 2.128, 0.35),
      over65: law(0.106, 1.465, 0.498, 0.49, 1.767, 0.571),
    },
    female: {
      from18to25: law(0.104, 1.399, 0.424, 0.862, 3.109, 0.189),
      from55to65: law(0.093, 1.504, 0.381, 0.86, 3.126, 0.349),
      over65: law(0.130, 1.299, 0.58, 0.587, 1.819, 0.348),
    },
  },
  ankleDorsiflexion: {
    male: {
      from18to25: law(0.033, 1.51, -0.187, 0.699, 1.94, 0.828),
      from55to65: law(0.028, 1.293, -0.284, 0.634, 1.759, 0.999),
      over65: law(0.029, 1.419, -0.174, 0.561, 1.558, 1.198),
    },
    female: {
      from18to25: law(0.027, 1.079, -0.302, 0.864, 2.399, 0.771),
      from55to65: law(0.024, 1.308, -0.254, 0.596, 1.654, 1.006),
      over65: law(0.022, 1.096, -0.369, 0.458, 1.242, 1.401),
    },
  },
} as const satisfies Readonly<Record<string, IHumanLegStrength>>;

function law(
  share: number,
  width: number,
  best: number,
  threeQuarters: number,
  half: number,
  braking: number,
): IHumanLegStrength.ILaw {
  return { share, width, best, threeQuarters, half, braking };
}
