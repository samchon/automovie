import type { IHumanDigitForm } from "./IHumanDigitForm";

/**
 * Toes of the left foot from their metatarsals outwards. `leftCalcaneus` is the
 * middle of the heel bone, from which every toe's first bone is counted.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted. Toes and foot were fitted together, since their roots pass
 * into each other over the heads of the metatarsals.
 */
export const HUMAN_TOE_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  bigtoe: {
    joints: ["leftCalcaneus", "leftHalluxProximal", "leftHalluxDistal"],
    roll: 1.6,
    tip: { along: 1.1524, side: -0.1092, front: 0.0867 },
    nail: { from: 0.612, to: 0.962, breadth: 0.799 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.4825 }, ratio: 0.9931, square: -0.0153, side: -0.1899, front: 0.0028 },
        { place: 0.912, girth: { ballOfFootCircumference: 0.5229 }, ratio: 0.8587, square: 0.0545, side: -0.2472, front: -0.1218 },
        { place: 1.565, girth: { ballOfFootCircumference: 0.4008 }, ratio: 0.9311, square: 0.004, side: -0.1983, front: -0.2325 },
        { place: 2.058, girth: { ballOfFootCircumference: 0.3342 }, ratio: 0.9376, square: 0.0166, side: -0.0075, front: -0.2944 },
        { place: 2.257, girth: { ballOfFootCircumference: 0.3435 }, ratio: 0.8894, square: 0.0043, side: -0.0331, front: -0.3189 },
        { place: 2.594, girth: { ballOfFootCircumference: 0.3125 }, ratio: 0.8738, square: -0.0263, side: -0.073, front: -0.2074 },
      ],
      swellings: {
        metatarsalHead: { place: 1.007, direction: 83.8, height: 0.4181, above: 0.207, below: 0.419, width: 41.9 },
        jointBack: { place: 2.091, direction: 103, height: 0.1341, above: 0.361, below: 0.289, width: 55.7 },
        middlePad: { place: 1.696, direction: 223.7, height: 0.2478, above: 0.273, below: 0.442, width: 29.6 },
        nailBed: { place: 2.722, direction: 71.1, height: -0.2954, above: 0.273, below: 0.183, width: 95.2 },
        tipSide: { place: 2.526, direction: 339.6, height: 0.1712, above: 1, below: 0.368, width: 34.6 },
        tipSideFar: { place: 2.677, direction: 221.1, height: 0.1986, above: 0.547, below: 0.509, width: 32.2 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.2, near: 0.35, band: { from: 0.9, to: 1.12 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  indextoe: {
    joints: ["leftCalcaneus", "leftToe2Proximal", "leftToe2Intermediate"],
    roll: -2.6,
    tip: { along: 1.4384, side: -0.1688, front: -0.1615 },
    nail: { from: 0.64, to: 0.965, breadth: 0.873 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3244 }, ratio: 0.7039, square: -0.0245, side: -0.1011, front: 0.0631 },
        { place: 1.223, girth: { ballOfFootCircumference: 0.4954 }, ratio: 0.5, square: 0.043, side: -0.6021, front: -0.185 },
        { place: 1.784, girth: { ballOfFootCircumference: 0.3248 }, ratio: 0.8997, square: -0.0049, side: -0.4661, front: -0.3327 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.249 }, ratio: 0.8736, square: 0.0679, side: -0.4601, front: -0.669 },
        { place: 2.602, girth: { ballOfFootCircumference: 0.2396 }, ratio: 0.7584, square: 0.0483, side: -0.3396, front: -0.4629 },
      ],
      swellings: {
        metatarsalHead: { place: 1.005, direction: 88.6, height: 0.0717, above: 0.2, below: 0.255, width: 42.9 },
        jointBack: { place: 2.283, direction: 91.9, height: 0.6812, above: 0.407, below: 0.429, width: 54.8 },
        middlePad: { place: 1.871, direction: 256.7, height: 0.2785, above: 0.25, below: 0.243, width: 70.4 },
        tipPad: { place: 2.621, direction: 278.1, height: 0.0553, above: 0.183, below: 0.169, width: 48.5 },
        nailBed: { place: 2.801, direction: 85.9, height: -0.3457, above: 0.206, below: 0.143, width: 80.8 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.2, near: 0.35, band: { from: 0.9, to: 1.12 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  middletoe: {
    joints: ["leftCalcaneus", "leftToe3Proximal", "leftToe3Intermediate"],
    roll: -2.8,
    tip: { along: 1.3452, side: -0.2412, front: -0.1772 },
    nail: { from: 0.643, to: 0.967, breadth: 0.887 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3164 }, ratio: 0.8338, square: 0.0261, side: -0.5024, front: 0.0061 },
        { place: 1.291, girth: { ballOfFootCircumference: 0.4429 }, ratio: 0.4164, square: -0.0813, side: -0.1127, front: -0.0923 },
        { place: 1.791, girth: { ballOfFootCircumference: 0.3055 }, ratio: 1.0849, square: -0.0418, side: -0.33, front: -0.4609 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.2123 }, ratio: 1.1268, square: 0.0561, side: -0.7371, front: -0.543 },
        { place: 2.604, girth: { ballOfFootCircumference: 0.2025 }, ratio: 0.9637, square: 0.0334, side: -0.5083, front: -0.3937 },
      ],
      swellings: {
        metatarsalHead: { place: 0.994, direction: 91.2, height: 0.0299, above: 0.199, below: 0.242, width: 46.4 },
        jointBack: { place: 2.253, direction: 73.7, height: 0.4042, above: 0.395, below: 0.313, width: 48.7 },
        middlePad: { place: 1.657, direction: 212.1, height: 0.4673, above: 0.342, below: 0.24, width: 24.9 },
        tipPad: { place: 2.582, direction: 259.9, height: 0.0963, above: 0.251, below: 0.235, width: 44.3 },
        nailBed: { place: 2.773, direction: 105.9, height: -0.3731, above: 0.175, below: 0.19, width: 86 },
        tipSide: { place: 2.502, direction: 354.1, height: 0.0899, above: 0.216, below: 0.181, width: 49.5 },
        tipSideFar: { place: 2.777, direction: 216, height: 0.1487, above: 0.255, below: 0.368, width: 35.1 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.2, near: 0.35, band: { from: 0.9, to: 1.12 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  ringtoe: {
    joints: ["leftCalcaneus", "leftToe4Proximal", "leftToe4Intermediate"],
    roll: -6.3,
    tip: { along: 1.4259, side: -0.2138, front: -0.4723 },
    nail: { from: 0.598, to: 0.933, breadth: 0.818 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3642 }, ratio: 1.0535, square: 0.006, side: -0.9233, front: -0.5561 },
        { place: 1.228, girth: { ballOfFootCircumference: 0.3809 }, ratio: 0.9583, square: 0.0282, side: -0.1453, front: -0.5549 },
        { place: 1.795, girth: { ballOfFootCircumference: 0.2775 }, ratio: 1.0966, square: 0.0316, side: -0.339, front: -0.5211 },
        { place: 2.288, girth: { ballOfFootCircumference: 0.1972 }, ratio: 1.2875, square: 0.0305, side: -0.9463, front: -0.4557 },
        { place: 2.607, girth: { ballOfFootCircumference: 0.1904 }, ratio: 1.1039, square: 0.0141, side: -0.6184, front: -0.345 },
      ],
      swellings: {
        metatarsalHead: { place: 1.029, direction: 89.2, height: 0.1277, above: 0.191, below: 0.267, width: 44.5 },
        jointBack: { place: 2.269, direction: 52.8, height: 0.3355, above: 0.29, below: 0.232, width: 35.8 },
        middlePad: { place: 1.842, direction: 271.1, height: 0.3801, above: 0.314, below: 0.441, width: 62.5 },
        tipPad: { place: 2.64, direction: 273.9, height: 0.0638, above: 0.197, below: 0.215, width: 51.3 },
        nailBed: { place: 2.827, direction: 96.8, height: -0.4996, above: 0.221, below: 0.148, width: 80.5 },
        tipSide: { place: 2.498, direction: 15.2, height: 0.276, above: 0.174, below: 0.226, width: 47.9 },
        tipSideFar: { place: 2.688, direction: 201.1, height: 0.0946, above: 0.314, below: 0.284, width: 36.4 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.2, near: 0.35, band: { from: 0.9, to: 1.12 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  littletoe: {
    joints: ["leftCalcaneus", "leftToe5Proximal", "leftToe5Intermediate"],
    roll: 6.5,
    tip: { along: 1.9891, side: -0.3302, front: -0.62 },
    nail: { from: 0.607, to: 0.922, breadth: 0.756 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.2412 }, ratio: 1.019, square: -0.0589, side: -0.9231, front: -0.9297 },
        { place: 1.404, girth: { ballOfFootCircumference: 0.2733 }, ratio: 1.0431, square: -0.0513, side: -0.164, front: -0.8053 },
        { place: 1.995, girth: { ballOfFootCircumference: 0.2052 }, ratio: 1.1346, square: 0.0034, side: -0.6443, front: -0.8277 },
        { place: 2.372, girth: { ballOfFootCircumference: 0.1887 }, ratio: 1.5034, square: 0.0701, side: -0.6566, front: -0.6563 },
        { place: 2.647, girth: { ballOfFootCircumference: 0.1837 }, ratio: 1.3319, square: 0.0493, side: -0.3503, front: -0.5354 },
      ],
      swellings: {
        metatarsalHead: { place: 1.012, direction: 92.2, height: 0.1025, above: 0.199, below: 0.245, width: 46.1 },
        middlePad: { place: 1.978, direction: 279.4, height: 0.3278, above: 0.489, below: 0.309, width: 56.5 },
        tipPad: { place: 2.683, direction: 267.3, height: -0.037, above: 0.224, below: 0.229, width: 49.6 },
        nailBed: { place: 2.828, direction: 95.7, height: -0.3986, above: 0.164, below: 0.196, width: 72 },
        tipSide: { place: 2.708, direction: 330.8, height: 0.1248, above: 0.15, below: 0.242, width: 38.9 },
        tipSideFar: { place: 2.66, direction: 179.2, height: 0.1671, above: 0.431, below: 0.241, width: 39.8 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.2, near: 0.35, band: { from: 0.9, to: 1.12 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
};
