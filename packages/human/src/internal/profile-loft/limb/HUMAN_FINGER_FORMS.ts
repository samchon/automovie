import type { IHumanDigitForm } from "./IHumanDigitForm";

/**
 * Thumb and fingers of the left hand from their metacarpals outwards.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted. Fingers and palm were fitted together, since their roots
 * pass into each other over the knuckles.
 */
export const HUMAN_FINGER_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  thumb: {
    joints: ["leftThumbMetacarpal", "leftThumbProximal", "leftThumbDistal"],
    roll: 74.2,
    tip: { along: 0.8498, side: 0, front: -0.1652 },
    nail: { from: 0.45, to: 0.875, breadth: 0.7 },
    skin: {
      stations: [
        { place: 0, girth: { handCircumference: 0.6846 }, ratio: 1.0838, square: -0.0444, side: -0.214, front: -0.6364 },
        { place: 0.5, girth: { handCircumference: 0.6047 }, ratio: 0.9474, square: 0.0044, side: -0.0778, front: -0.2223 },
        { place: 1, girth: { handCircumference: 0.4078 }, ratio: 0.8807, square: 0.0121, side: 0.1379, front: -0.3253 },
        { place: 1.5, girth: { handCircumference: 0.3053 }, ratio: 0.8001, square: 0.0128, side: 0.0008, front: -0.1216 },
        { place: 2, girth: { handCircumference: 0.3173 }, ratio: 0.822, square: 0.0171, side: 0.0009, front: -0.5769 },
        { place: 2.45, girth: { handCircumference: 0.2726 }, ratio: 0.8243, square: -0.0117, side: 0.1414, front: -0.4914 },
      ],
      swellings: {
        knuckleBack: { place: 0.944, direction: 99.3, height: 0.466, above: 0.365, below: 0.394, width: 73.5 },
        jointBack: { place: 1.948, direction: 82.7, height: 0.5214, above: 0.432, below: 0.409, width: 79.8 },
        proximalPad: { place: 0.584, direction: 233.2, height: 0.2894, above: 0.804, below: 0.766, width: 41.1 },
        middlePad: { place: 1.453, direction: 278.9, height: 0.3734, above: 0.283, below: 0.327, width: 62.5 },
        tipPad: { place: 2.529, direction: 223.9, height: 0.1473, above: 0.384, below: 0.389, width: 54.9 },
        nailBed: { place: 2.734, direction: 104.1, height: -0.5164, above: 0.369, below: 0.251, width: 101.8 },
        tipSide: { place: 2.496, direction: 352.8, height: 0.0861, above: 0.381, below: 0.377, width: 38.3 },
      },
      reach: { from: -0.4, root: -0.1, to: 3, depth: 0.2, near: 0.35, band: { from: -0.1, to: 0.45 }, round: [{ from: -0.1, to: -0.4, power: 2 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  index: {
    joints: ["leftHand", "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    roll: 14.7,
    tip: { along: 0.8962, side: 0, front: -0.0501 },
    nail: { from: 0.48, to: 0.93, breadth: 0.63 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4873 }, ratio: 0.8258, square: 0.0575, side: 0.3539, front: -0.131 },
        { place: 1.1, girth: { handCircumference: 0.4065 }, ratio: 0.781, square: 0.002, side: 0.0923, front: -0.2797 },
        { place: 1.55, girth: { handCircumference: 0.3126 }, ratio: 0.8814, square: 0.0242, side: 0.0779, front: 0.0401 },
        { place: 2, girth: { handCircumference: 0.3004 }, ratio: 0.7988, square: 0.0359, side: 0.101, front: -0.0169 },
        { place: 2.5, girth: { handCircumference: 0.2623 }, ratio: 0.843, square: 0.0191, side: 0.144, front: -0.0545 },
        { place: 3, girth: { handCircumference: 0.2423 }, ratio: 0.8582, square: 0.0118, side: 0.1753, front: -0.0652 },
        { place: 3.45, girth: { handCircumference: 0.2201 }, ratio: 0.8441, square: -0.0136, side: 0.19, front: -0.1023 },
      ],
      swellings: {
        metacarpalHead: { place: 1.057, direction: 87, height: 0.4753, above: 0.211, below: 0.345, width: 65.2 },
        knuckleBack: { place: 2.045, direction: 92.3, height: 0.2089, above: 0.221, below: 0.231, width: 68.4 },
        jointBack: { place: 2.981, direction: 84.6, height: 0.0136, above: 0.31, below: 0.267, width: 43.5 },
        proximalPad: { place: 1.662, direction: 273.6, height: 0.2226, above: 0.195, below: 0.319, width: 90.6 },
        middlePad: { place: 2.42, direction: 259.2, height: 0.0955, above: 0.252, below: 0.254, width: 63.2 },
        tipPad: { place: 3.491, direction: 262.3, height: 0.0338, above: 0.379, below: 0.349, width: 45 },
        nailBed: { place: 3.624, direction: 105.7, height: -0.3888, above: 0.307, below: 0.335, width: 99.8 },
        tipSide: { place: 3.497, direction: 0.7, height: 0.0769, above: 0.404, below: 0.373, width: 36.2 },
        tipSideFar: { place: 3.552, direction: 213.5, height: 0.181, above: 0.508, below: 0.498, width: 36.3 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.2, near: 0.35, band: { from: 0.85, to: 1.15 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  middle: {
    joints: ["leftHand", "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal"],
    roll: 3.2,
    tip: { along: 0.7888, side: 0, front: -0.0983 },
    nail: { from: 0.47, to: 0.94, breadth: 0.65 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4166 }, ratio: 0.9252, square: 0.0042, side: 0.1154, front: -0.1204 },
        { place: 1.1, girth: { handCircumference: 0.3521 }, ratio: 0.9117, square: -0.0185, side: 0.1168, front: -0.4498 },
        { place: 1.55, girth: { handCircumference: 0.3098 }, ratio: 1.0115, square: 0.0188, side: 0.0143, front: -0.1416 },
        { place: 2, girth: { handCircumference: 0.3156 }, ratio: 0.9061, square: 0.0323, side: 0.0491, front: 0.0414 },
        { place: 2.5, girth: { handCircumference: 0.2722 }, ratio: 0.8127, square: 0.0389, side: 0.043, front: 0.1928 },
        { place: 3, girth: { handCircumference: 0.2511 }, ratio: 0.8235, square: 0.0276, side: 0.0702, front: -0.0067 },
        { place: 3.45, girth: { handCircumference: 0.2275 }, ratio: 0.8276, square: -0.0101, side: 0.0706, front: -0.0324 },
      ],
      swellings: {
        metacarpalHead: { place: 1.079, direction: 92.7, height: 0.386, above: 0.192, below: 0.302, width: 48 },
        knuckleBack: { place: 2.048, direction: 93.8, height: 0.201, above: 0.211, below: 0.207, width: 73.6 },
        jointBack: { place: 2.93, direction: 84.8, height: 0.0916, above: 0.374, below: 0.276, width: 54.5 },
        middlePad: { place: 2.516, direction: 274.6, height: 0.3375, above: 0.273, below: 0.366, width: 83.5 },
        tipPad: { place: 3.5, direction: 269.2, height: -0.0097, above: 0.344, below: 0.346, width: 46.5 },
        nailBed: { place: 3.642, direction: 94.5, height: -0.3893, above: 0.3, below: 0.306, width: 94.5 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.2, near: 0.35, band: { from: 0.85, to: 1.15 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  ring: {
    joints: ["leftHand", "leftRingProximal", "leftRingIntermediate", "leftRingDistal"],
    roll: 4.5,
    tip: { along: 0.8398, side: 0, front: 0.0337 },
    nail: { from: 0.47, to: 0.92, breadth: 0.7 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4925 }, ratio: 0.9036, square: 0.1261, side: 0.2232, front: -0.3502 },
        { place: 1.1, girth: { handCircumference: 0.3986 }, ratio: 0.7952, square: 0.15, side: 0.162, front: -0.4948 },
        { place: 1.55, girth: { handCircumference: 0.2987 }, ratio: 0.9127, square: 0.0538, side: 0.0772, front: -0.2102 },
        { place: 2, girth: { handCircumference: 0.303 }, ratio: 0.9565, square: 0.0299, side: -0.0317, front: 0.0137 },
        { place: 2.5, girth: { handCircumference: 0.2533 }, ratio: 0.8119, square: 0.0244, side: -0.0767, front: 0.1378 },
        { place: 3, girth: { handCircumference: 0.232 }, ratio: 0.7992, square: 0.0107, side: -0.091, front: -0.0747 },
        { place: 3.45, girth: { handCircumference: 0.2088 }, ratio: 0.8231, square: -0.015, side: -0.0415, front: -0.0752 },
      ],
      swellings: {
        metacarpalHead: { place: 1.088, direction: 91.6, height: 0.4494, above: 0.267, below: 0.501, width: 37.5 },
        knuckleBack: { place: 2.044, direction: 72, height: 0.1499, above: 0.306, below: 0.19, width: 59.4 },
        jointBack: { place: 2.921, direction: 86.8, height: 0.2383, above: 0.424, below: 0.3, width: 74.2 },
        middlePad: { place: 2.566, direction: 264.4, height: 0.3153, above: 0.295, below: 0.357, width: 82 },
        tipPad: { place: 3.502, direction: 267.3, height: 0.0062, above: 0.323, below: 0.336, width: 48.3 },
        nailBed: { place: 3.658, direction: 102, height: -0.3442, above: 0.268, below: 0.289, width: 92.3 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.2, near: 0.35, band: { from: 0.85, to: 1.15 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  pinky: {
    joints: ["leftHand", "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal"],
    roll: -10,
    tip: { along: 1.0565, side: 0, front: -0.0906 },
    nail: { from: 0.51, to: 0.92, breadth: 0.68 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.324 }, ratio: 0.787, square: 0.0053, side: -0.0335, front: -0.0074 },
        { place: 1.1, girth: { handCircumference: 0.2979 }, ratio: 0.8327, square: -0.0011, side: 0.0211, front: 0.1677 },
        { place: 1.55, girth: { handCircumference: 0.2643 }, ratio: 0.9918, square: -0.0056, side: -0.0065, front: 0.1173 },
        { place: 2, girth: { handCircumference: 0.2532 }, ratio: 0.9005, square: 0.0134, side: -0.0891, front: -0.0158 },
        { place: 2.5, girth: { handCircumference: 0.2304 }, ratio: 0.8582, square: 0.013, side: -0.116, front: 0.0135 },
        { place: 3, girth: { handCircumference: 0.2112 }, ratio: 0.7874, square: 0.0331, side: -0.0874, front: -0.0799 },
        { place: 3.45, girth: { handCircumference: 0.196 }, ratio: 0.8201, square: -0.0009, side: -0.0067, front: -0.1688 },
      ],
      swellings: {
        metacarpalHead: { place: 0.945, direction: 92.7, height: 0.2643, above: 0.176, below: 0.266, width: 80.4 },
        knuckleBack: { place: 2.066, direction: 75.9, height: 0.1589, above: 0.204, below: 0.255, width: 53.3 },
        jointBack: { place: 2.981, direction: 87.8, height: 0.1841, above: 0.391, below: 0.285, width: 53.6 },
        middlePad: { place: 2.505, direction: 258.7, height: 0.2072, above: 0.275, below: 0.363, width: 75.7 },
        tipPad: { place: 3.498, direction: 281.2, height: 0.0645, above: 0.311, below: 0.327, width: 52.3 },
        nailBed: { place: 3.632, direction: 84.8, height: -0.3431, above: 0.193, below: 0.303, width: 87.1 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.2, near: 0.35, band: { from: 0.85, to: 1.15 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
};
