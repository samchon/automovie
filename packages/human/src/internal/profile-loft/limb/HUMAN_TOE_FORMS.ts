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
        { place: 0.82, girth: { ballOfFootCircumference: 0.4648 }, ratio: 0.9272, square: -0.0097, side: -0.1923, front: -0.0293 },
        { place: 0.912, girth: { ballOfFootCircumference: 0.5116 }, ratio: 0.8224, square: 0.0511, side: -0.2486, front: -0.1008 },
        { place: 1.565, girth: { ballOfFootCircumference: 0.4216 }, ratio: 0.9254, square: 0.0044, side: -0.2261, front: -0.2115 },
        { place: 2.058, girth: { ballOfFootCircumference: 0.3382 }, ratio: 0.916, square: 0.0126, side: -0.0164, front: -0.3028 },
        { place: 2.257, girth: { ballOfFootCircumference: 0.3446 }, ratio: 0.8774, square: 0.0089, side: -0.037, front: -0.3334 },
        { place: 2.594, girth: { ballOfFootCircumference: 0.3126 }, ratio: 0.8706, square: -0.0202, side: -0.0749, front: -0.2161 },
      ],
      swellings: {
        metatarsalHead: { place: 0.998, direction: 85.9, height: 0.3678, above: 0.219, below: 0.369, width: 41.4 },
        jointBack: { place: 2.103, direction: 99.7, height: 0.1498, above: 0.346, below: 0.295, width: 56.3 },
        middlePad: { place: 1.693, direction: 221.7, height: 0.3673, above: 0.271, below: 0.395, width: 28.8 },
        nailBed: { place: 2.724, direction: 71.8, height: -0.2938, above: 0.267, below: 0.182, width: 95 },
        tipSide: { place: 2.534, direction: 340.6, height: 0.1666, above: 1, below: 0.361, width: 33.2 },
        tipSideFar: { place: 2.676, direction: 220.7, height: 0.1911, above: 0.52, below: 0.498, width: 33.1 },
      },
      reach: { from: 0.7, root: 0.7, to: 3, depth: 0, near: 0, round: [{ from: 0.95, to: 0.7, power: 2.3 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  indextoe: {
    joints: ["leftCalcaneus", "leftToe2Proximal", "leftToe2Intermediate"],
    roll: -2.6,
    tip: { along: 1.4384, side: -0.1688, front: -0.1615 },
    nail: { from: 0.64, to: 0.965, breadth: 0.873 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3469 }, ratio: 0.7371, square: -0.0235, side: -0.1356, front: 0.2411 },
        { place: 1.223, girth: { ballOfFootCircumference: 0.5094 }, ratio: 0.6246, square: 0.0358, side: -0.3533, front: -0.2018 },
        { place: 1.784, girth: { ballOfFootCircumference: 0.3349 }, ratio: 0.8801, square: 0.0304, side: -0.4153, front: -0.3486 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.2426 }, ratio: 0.8526, square: 0.0762, side: -0.4438, front: -0.6189 },
        { place: 2.602, girth: { ballOfFootCircumference: 0.2368 }, ratio: 0.7647, square: 0.0492, side: -0.3254, front: -0.4314 },
      ],
      swellings: {
        metatarsalHead: { place: 1.013, direction: 88.5, height: 0.1381, above: 0.2, below: 0.255, width: 43.3 },
        jointBack: { place: 2.277, direction: 92.5, height: 0.6778, above: 0.421, below: 0.403, width: 52.4 },
        middlePad: { place: 1.869, direction: 251.7, height: 0.3196, above: 0.248, below: 0.215, width: 72.3 },
        tipPad: { place: 2.617, direction: 275.3, height: 0.0651, above: 0.188, below: 0.171, width: 50.1 },
        nailBed: { place: 2.8, direction: 87.1, height: -0.3327, above: 0.197, below: 0.146, width: 83.1 },
      },
      reach: { from: 0.7, root: 0.7, to: 3, depth: 0, near: 0, round: [{ from: 0.95, to: 0.7, power: 2.3 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  middletoe: {
    joints: ["leftCalcaneus", "leftToe3Proximal", "leftToe3Intermediate"],
    roll: -2.8,
    tip: { along: 1.3452, side: -0.2412, front: -0.1772 },
    nail: { from: 0.643, to: 0.967, breadth: 0.887 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3346 }, ratio: 0.8417, square: 0.0258, side: -0.5691, front: 0.1798 },
        { place: 1.291, girth: { ballOfFootCircumference: 0.4322 }, ratio: 0.565, square: -0.0498, side: -0.1981, front: -0.218 },
        { place: 1.791, girth: { ballOfFootCircumference: 0.3106 }, ratio: 1.1223, square: -0.0308, side: -0.284, front: -0.4642 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.2134 }, ratio: 1.1386, square: 0.0595, side: -0.684, front: -0.5129 },
        { place: 2.604, girth: { ballOfFootCircumference: 0.2018 }, ratio: 0.9798, square: 0.0374, side: -0.4964, front: -0.3871 },
      ],
      swellings: {
        metatarsalHead: { place: 0.997, direction: 91.5, height: 0.0416, above: 0.199, below: 0.242, width: 46.8 },
        jointBack: { place: 2.27, direction: 76.6, height: 0.3566, above: 0.355, below: 0.295, width: 47.2 },
        middlePad: { place: 1.683, direction: 214.8, height: 0.3667, above: 0.341, below: 0.264, width: 28.3 },
        tipPad: { place: 2.607, direction: 259.7, height: 0.0694, above: 0.251, below: 0.241, width: 44.9 },
        nailBed: { place: 2.767, direction: 107.6, height: -0.3692, above: 0.172, below: 0.199, width: 85 },
        tipSide: { place: 2.512, direction: 354.4, height: 0.0821, above: 0.213, below: 0.181, width: 48 },
        tipSideFar: { place: 2.761, direction: 216.3, height: 0.1429, above: 0.261, below: 0.365, width: 37.2 },
      },
      reach: { from: 0.7, root: 0.7, to: 3, depth: 0, near: 0, round: [{ from: 0.95, to: 0.7, power: 2.3 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  ringtoe: {
    joints: ["leftCalcaneus", "leftToe4Proximal", "leftToe4Intermediate"],
    roll: -6.3,
    tip: { along: 1.4259, side: -0.2138, front: -0.4723 },
    nail: { from: 0.598, to: 0.933, breadth: 0.818 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.359 }, ratio: 1.0635, square: 0.0116, side: -0.7026, front: -0.5633 },
        { place: 1.228, girth: { ballOfFootCircumference: 0.3722 }, ratio: 0.8651, square: 0.0416, side: -0.1386, front: -0.5217 },
        { place: 1.795, girth: { ballOfFootCircumference: 0.2803 }, ratio: 1.082, square: 0.0216, side: -0.3417, front: -0.5296 },
        { place: 2.288, girth: { ballOfFootCircumference: 0.1968 }, ratio: 1.3045, square: 0.0397, side: -0.9341, front: -0.4686 },
        { place: 2.607, girth: { ballOfFootCircumference: 0.1896 }, ratio: 1.1065, square: 0.0218, side: -0.6159, front: -0.3477 },
      ],
      swellings: {
        metatarsalHead: { place: 1.036, direction: 87.4, height: 0.1636, above: 0.191, below: 0.27, width: 47.4 },
        jointBack: { place: 2.272, direction: 54.9, height: 0.3276, above: 0.289, below: 0.234, width: 35.7 },
        middlePad: { place: 1.821, direction: 268.3, height: 0.3718, above: 0.298, below: 0.434, width: 67 },
        tipPad: { place: 2.633, direction: 272.4, height: 0.0516, above: 0.207, below: 0.216, width: 49.7 },
        nailBed: { place: 2.828, direction: 99.7, height: -0.5025, above: 0.224, below: 0.153, width: 80.2 },
        tipSide: { place: 2.494, direction: 15, height: 0.2762, above: 0.173, below: 0.218, width: 46.6 },
        tipSideFar: { place: 2.69, direction: 200.8, height: 0.0845, above: 0.305, below: 0.285, width: 35.6 },
      },
      reach: { from: 0.7, root: 0.7, to: 3, depth: 0, near: 0, round: [{ from: 0.95, to: 0.7, power: 2.3 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  littletoe: {
    joints: ["leftCalcaneus", "leftToe5Proximal", "leftToe5Intermediate"],
    roll: 6.5,
    tip: { along: 1.9891, side: -0.3302, front: -0.62 },
    nail: { from: 0.607, to: 0.922, breadth: 0.756 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.2505 }, ratio: 1.0289, square: -0.0523, side: -0.8946, front: -0.9888 },
        { place: 1.404, girth: { ballOfFootCircumference: 0.2767 }, ratio: 1.1543, square: -0.0412, side: -0.3151, front: -0.9217 },
        { place: 1.995, girth: { ballOfFootCircumference: 0.2336 }, ratio: 1.1063, square: 0.0091, side: -0.4736, front: -0.8375 },
        { place: 2.372, girth: { ballOfFootCircumference: 0.1961 }, ratio: 1.471, square: 0.0683, side: -0.6096, front: -0.6565 },
        { place: 2.647, girth: { ballOfFootCircumference: 0.1851 }, ratio: 1.3354, square: 0.0532, side: -0.3473, front: -0.5416 },
      ],
      swellings: {
        metatarsalHead: { place: 1.011, direction: 90.6, height: 0.0714, above: 0.199, below: 0.254, width: 45.1 },
        middlePad: { place: 1.995, direction: 279.9, height: 0.3436, above: 0.474, below: 0.323, width: 55.6 },
        tipPad: { place: 2.678, direction: 267.1, height: -0.039, above: 0.226, below: 0.229, width: 49.5 },
        nailBed: { place: 2.825, direction: 97, height: -0.3737, above: 0.156, below: 0.205, width: 68.9 },
        tipSide: { place: 2.705, direction: 330.4, height: 0.1193, above: 0.152, below: 0.242, width: 38.5 },
        tipSideFar: { place: 2.661, direction: 179.9, height: 0.1773, above: 0.413, below: 0.24, width: 40.6 },
      },
      reach: { from: 0.7, root: 0.7, to: 3, depth: 0, near: 0, round: [{ from: 0.95, to: 0.7, power: 2.3 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
};
