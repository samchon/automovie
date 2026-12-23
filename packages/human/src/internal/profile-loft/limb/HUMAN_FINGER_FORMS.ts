import type { IHumanDigitForm } from "./IHumanDigitForm";

/**
 * Thumb and fingers of the left hand round their free joints.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_FINGER_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  thumb: {
    joints: ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal"],
    roll: 74.5,
    tip: { along: 0.9525, side: -0.0309, front: -0.1934 },
    nail: { from: 0.384, to: 0.95, breadth: 0.807 },
    skin: {
      stations: [
        { place: 0, girth: { handCircumference: 0.626 }, ratio: 1.0625, square: 0.0167, side: -0.0097, front: -0.2089 },
        { place: 0.5, girth: { handCircumference: 0.5801 }, ratio: 0.8212, square: 0.0377, side: -0.0605, front: -0.2031 },
        { place: 1, girth: { handCircumference: 0.4024 }, ratio: 0.8446, square: 0.0341, side: 0.0349, front: -0.2072 },
        { place: 1.5, girth: { handCircumference: 0.3066 }, ratio: 0.9234, square: 0.0144, side: 0.0134, front: -0.0705 },
        { place: 2, girth: { handCircumference: 0.3168 }, ratio: 0.8339, square: 0.0255, side: -0.0204, front: -0.3276 },
        { place: 2.45, girth: { handCircumference: 0.2787 }, ratio: 0.8215, square: 0.0022, side: -0.0142, front: -0.3104 },
      ],
      swellings: {
        knuckleBack: { place: 0.937, direction: 85.9, height: 0.3222, above: 0.3, below: 0.268, width: 54.7 },
        jointBack: { place: 1.97, direction: 84.9, height: 0.269, above: 0.334, below: 0.306, width: 56.5 },
        proximalPad: { place: 0.493, direction: 250, height: 0.2718, above: 0.636, below: 0.674, width: 39.1 },
        middlePad: { place: 1.474, direction: 269.2, height: 0.214, above: 0.307, below: 0.264, width: 54.5 },
        tipPad: { place: 2.486, direction: 256.4, height: 0.1574, above: 0.418, below: 0.346, width: 52.3 },
        nailBed: { place: 2.572, direction: 99.6, height: -0.3325, above: 0.29, below: 0.281, width: 64 },
        tipSide: { place: 2.497, direction: 356.8, height: 0.0332, above: 0.374, below: 0.36, width: 38.5 },
      },
      reach: { from: -0.2, root: -0.2, to: 3, depth: 0, near: 0, round: [{ from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  index: {
    joints: ["leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    roll: 14.5,
    tip: { along: 0.9707, side: 0.042, front: -0.0398 },
    nail: { from: 0.392, to: 0.964, breadth: 0.837 },
    skin: {
      stations: [
        { place: 0.1, girth: { handCircumference: 0.3944 }, ratio: 0.8548, square: -0.0393, side: -0.0741, front: -0.0474 },
        { place: 0.55, girth: { handCircumference: 0.3152 }, ratio: 0.8668, square: 0.0299, side: 0.0299, front: 0.087 },
        { place: 1, girth: { handCircumference: 0.3048 }, ratio: 0.7876, square: 0.0471, side: 0.0698, front: 0.0103 },
        { place: 1.5, girth: { handCircumference: 0.2645 }, ratio: 0.8322, square: 0.0261, side: 0.1097, front: -0.0641 },
        { place: 2, girth: { handCircumference: 0.2457 }, ratio: 0.8156, square: 0.0295, side: 0.1272, front: -0.0889 },
        { place: 2.45, girth: { handCircumference: 0.2258 }, ratio: 0.8149, square: -0.0033, side: 0.1007, front: -0.1067 },
      ],
      swellings: {
        knuckleBack: { place: 1.015, direction: 96.8, height: 0.1365, above: 0.243, below: 0.223, width: 47.1 },
        jointBack: { place: 1.996, direction: 89.4, height: 0.056, above: 0.285, below: 0.262, width: 41.3 },
        proximalPad: { place: 0.617, direction: 278.3, height: 0.23, above: 0.175, below: 0.335, width: 71.9 },
        middlePad: { place: 1.486, direction: 269.3, height: 0.076, above: 0.303, below: 0.263, width: 51.9 },
        tipPad: { place: 2.498, direction: 267.8, height: 0.0364, above: 0.357, below: 0.343, width: 46.6 },
        nailBed: { place: 2.585, direction: 97, height: -0.2673, above: 0.25, below: 0.308, width: 57.2 },
        tipSide: { place: 2.499, direction: 359.2, height: 0.0277, above: 0.363, below: 0.357, width: 39 },
        tipSideFar: { place: 2.502, direction: 193.2, height: 0.0754, above: 0.38, below: 0.392, width: 37.1 },
      },
      reach: { from: -0.05, root: -0.05, to: 3, depth: 0, near: 0, round: [{ from: 0.3, to: -0.05, power: 2.3 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  middle: {
    joints: ["leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal"],
    roll: 5.9,
    tip: { along: 0.8045, side: 0.0241, front: 0.0194 },
    nail: { from: 0.402, to: 0.967, breadth: 0.841 },
    skin: {
      stations: [
        { place: 0.1, girth: { handCircumference: 0.3994 }, ratio: 0.921, square: -0.1091, side: 0.1094, front: -0.3161 },
        { place: 0.55, girth: { handCircumference: 0.3204 }, ratio: 1.0004, square: 0.0207, side: 0.01, front: -0.1379 },
        { place: 1, girth: { handCircumference: 0.3219 }, ratio: 0.8773, square: 0.0359, side: 0.0451, front: 0.0553 },
        { place: 1.5, girth: { handCircumference: 0.2744 }, ratio: 0.8136, square: 0.035, side: 0.0574, front: 0.1198 },
        { place: 2, girth: { handCircumference: 0.2538 }, ratio: 0.8312, square: 0.0302, side: 0.0745, front: -0.0124 },
        { place: 2.45, girth: { handCircumference: 0.2327 }, ratio: 0.8311, square: -0.0081, side: 0.0431, front: -0.0721 },
      ],
      swellings: {
        knuckleBack: { place: 1.02, direction: 91.6, height: 0.1464, above: 0.192, below: 0.198, width: 52.2 },
        jointBack: { place: 1.993, direction: 88.9, height: 0.0411, above: 0.291, below: 0.255, width: 41.5 },
        middlePad: { place: 1.51, direction: 273.4, height: 0.226, above: 0.24, below: 0.337, width: 66.5 },
        tipPad: { place: 2.5, direction: 269.7, height: 0.0067, above: 0.347, below: 0.347, width: 45.4 },
        nailBed: { place: 2.587, direction: 94.7, height: -0.2887, above: 0.262, below: 0.273, width: 61.1 },
      },
      reach: { from: -0.05, root: -0.05, to: 3, depth: 0, near: 0, round: [{ from: 0.3, to: -0.05, power: 2.3 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  ring: {
    joints: ["leftRingProximal", "leftRingIntermediate", "leftRingDistal"],
    roll: 6.1,
    tip: { along: 0.6875, side: 0.0216, front: 0.0108 },
    nail: { from: 0.399, to: 0.969, breadth: 0.827 },
    skin: {
      stations: [
        { place: 0.1, girth: { handCircumference: 0.4004 }, ratio: 0.9635, square: 0.0372, side: 0.2071, front: -0.282 },
        { place: 0.55, girth: { handCircumference: 0.3052 }, ratio: 0.993, square: 0.0048, side: 0.0988, front: -0.0737 },
        { place: 1, girth: { handCircumference: 0.3084 }, ratio: 0.9273, square: 0.0342, side: -0.0292, front: 0.0077 },
        { place: 1.5, girth: { handCircumference: 0.2568 }, ratio: 0.8145, square: 0.0224, side: -0.0665, front: 0.1114 },
        { place: 2, girth: { handCircumference: 0.2324 }, ratio: 0.8121, square: 0.0216, side: -0.0986, front: -0.0392 },
        { place: 2.45, girth: { handCircumference: 0.213 }, ratio: 0.8276, square: -0.0104, side: -0.0718, front: -0.0922 },
      ],
      swellings: {
        knuckleBack: { place: 1.024, direction: 75.2, height: 0.179, above: 0.274, below: 0.223, width: 48.7 },
        jointBack: { place: 1.982, direction: 86.3, height: 0.1235, above: 0.327, below: 0.253, width: 46.4 },
        middlePad: { place: 1.53, direction: 259.5, height: 0.2358, above: 0.243, below: 0.377, width: 61.1 },
        tipPad: { place: 2.501, direction: 269.3, height: 0.0276, above: 0.335, below: 0.344, width: 45.8 },
        nailBed: { place: 2.59, direction: 95.9, height: -0.216, above: 0.262, below: 0.302, width: 54.7 },
      },
      reach: { from: -0.05, root: -0.05, to: 3, depth: 0, near: 0, round: [{ from: 0.3, to: -0.05, power: 2.3 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  pinky: {
    joints: ["leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal"],
    roll: -4.5,
    tip: { along: 1.4042, side: 0.0539, front: -0.0666 },
    nail: { from: 0.388, to: 0.963, breadth: 0.822 },
    skin: {
      stations: [
        { place: 0.1, girth: { handCircumference: 0.3476 }, ratio: 0.8447, square: -0.0067, side: 0.1716, front: -0.011 },
        { place: 0.55, girth: { handCircumference: 0.2651 }, ratio: 0.9538, square: -0.0081, side: 0.0316, front: 0.1251 },
        { place: 1, girth: { handCircumference: 0.2584 }, ratio: 0.8932, square: 0.0258, side: -0.0609, front: -0.0173 },
        { place: 1.5, girth: { handCircumference: 0.2332 }, ratio: 0.8275, square: 0.0229, side: -0.0855, front: 0.0577 },
        { place: 2, girth: { handCircumference: 0.2138 }, ratio: 0.7903, square: 0.031, side: -0.0696, front: -0.0246 },
        { place: 2.45, girth: { handCircumference: 0.1986 }, ratio: 0.828, square: 0.0016, side: -0.0256, front: -0.0857 },
      ],
      swellings: {
        knuckleBack: { place: 1.025, direction: 78.8, height: 0.1467, above: 0.237, below: 0.276, width: 42.4 },
        jointBack: { place: 1.997, direction: 86.7, height: 0.1172, above: 0.293, below: 0.269, width: 43.1 },
        middlePad: { place: 1.51, direction: 262.5, height: 0.2866, above: 0.258, below: 0.364, width: 60.9 },
        tipPad: { place: 2.5, direction: 269.9, height: 0.0489, above: 0.325, below: 0.339, width: 46.8 },
        nailBed: { place: 2.599, direction: 91.8, height: -0.2543, above: 0.216, below: 0.326, width: 55.4 },
      },
      reach: { from: -0.05, root: -0.05, to: 3, depth: 0, near: 0, round: [{ from: 0.3, to: -0.05, power: 2.3 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
};
