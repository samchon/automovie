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
        { place: 0, girth: { handCircumference: 0.7175 }, ratio: 1.0147, square: -0.031, side: -0.2121, front: -0.5345 },
        { place: 0.5, girth: { handCircumference: 0.5821 }, ratio: 0.8975, square: 0.0311, side: -0.0441, front: -0.2282 },
        { place: 1, girth: { handCircumference: 0.4041 }, ratio: 0.8081, square: 0.0529, side: 0.1646, front: -0.2604 },
        { place: 1.5, girth: { handCircumference: 0.3052 }, ratio: 0.8109, square: 0.0127, side: -0.0039, front: -0.0914 },
        { place: 2, girth: { handCircumference: 0.3173 }, ratio: 0.8203, square: 0.0175, side: 0.0101, front: -0.5644 },
        { place: 2.45, girth: { handCircumference: 0.272 }, ratio: 0.809, square: -0.0114, side: 0.1484, front: -0.4893 },
      ],
      swellings: {
        knuckleBack: { place: 0.949, direction: 100.1, height: 0.4294, above: 0.313, below: 0.367, width: 65 },
        jointBack: { place: 1.941, direction: 83.1, height: 0.507, above: 0.426, below: 0.411, width: 81 },
        proximalPad: { place: 0.567, direction: 238.1, height: 0.34, above: 0.807, below: 0.829, width: 47 },
        middlePad: { place: 1.454, direction: 283.2, height: 0.3473, above: 0.272, below: 0.322, width: 62.9 },
        tipPad: { place: 2.521, direction: 228.7, height: 0.1459, above: 0.385, below: 0.38, width: 57.5 },
        nailBed: { place: 2.711, direction: 102.1, height: -0.5375, above: 0.33, below: 0.258, width: 96.8 },
        tipSide: { place: 2.498, direction: 352.6, height: 0.0755, above: 0.377, below: 0.371, width: 38 },
      },
      reach: { from: -0.3, root: -0.3, to: 3, depth: 0, near: 0, round: [{ from: 0.35, to: -0.3, power: 2.3 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  index: {
    joints: ["leftHand", "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    roll: 14.7,
    tip: { along: 0.8962, side: 0, front: -0.0501 },
    nail: { from: 0.48, to: 0.93, breadth: 0.63 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4773 }, ratio: 0.7446, square: -0.0375, side: 0.2833, front: -0.0596 },
        { place: 1.1, girth: { handCircumference: 0.4118 }, ratio: 0.7731, square: 0.0094, side: 0.0807, front: -0.2061 },
        { place: 1.55, girth: { handCircumference: 0.3129 }, ratio: 0.8831, square: 0.0231, side: 0.0609, front: 0.0756 },
        { place: 2, girth: { handCircumference: 0.3005 }, ratio: 0.7976, square: 0.038, side: 0.0969, front: -0.0156 },
        { place: 2.5, girth: { handCircumference: 0.2622 }, ratio: 0.8411, square: 0.0187, side: 0.1432, front: -0.0529 },
        { place: 3, girth: { handCircumference: 0.2419 }, ratio: 0.8522, square: 0.0136, side: 0.1755, front: -0.0723 },
        { place: 3.45, girth: { handCircumference: 0.2203 }, ratio: 0.8318, square: -0.0107, side: 0.1911, front: -0.1094 },
      ],
      swellings: {
        metacarpalHead: { place: 1.059, direction: 88, height: 0.4011, above: 0.213, below: 0.311, width: 60.7 },
        knuckleBack: { place: 2.044, direction: 92.7, height: 0.2067, above: 0.222, below: 0.227, width: 66.5 },
        jointBack: { place: 2.982, direction: 84.9, height: 0.024, above: 0.309, below: 0.267, width: 43.4 },
        proximalPad: { place: 1.649, direction: 277.8, height: 0.2554, above: 0.188, below: 0.317, width: 90.2 },
        middlePad: { place: 2.432, direction: 259.8, height: 0.0968, above: 0.256, below: 0.252, width: 61.8 },
        tipPad: { place: 3.492, direction: 262.2, height: 0.0389, above: 0.377, below: 0.349, width: 45.3 },
        nailBed: { place: 3.631, direction: 104.8, height: -0.4051, above: 0.291, below: 0.325, width: 95.5 },
        tipSide: { place: 3.497, direction: 2, height: 0.0706, above: 0.396, below: 0.371, width: 36.4 },
        tipSideFar: { place: 3.543, direction: 213.4, height: 0.1658, above: 0.479, below: 0.48, width: 35.8 },
      },
      reach: { from: 0.7, root: 0.7, to: 4, depth: 0, near: 0, round: [{ from: 1.15, to: 0.7, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  middle: {
    joints: ["leftHand", "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal"],
    roll: 3.2,
    tip: { along: 0.7888, side: 0, front: -0.0983 },
    nail: { from: 0.47, to: 0.94, breadth: 0.65 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4829 }, ratio: 0.751, square: -0.0601, side: 0.2602, front: -0.7511 },
        { place: 1.1, girth: { handCircumference: 0.3939 }, ratio: 0.9169, square: -0.0013, side: 0.1881, front: -0.5147 },
        { place: 1.55, girth: { handCircumference: 0.3127 }, ratio: 1.0251, square: 0.0273, side: 0.011, front: -0.1371 },
        { place: 2, girth: { handCircumference: 0.3164 }, ratio: 0.9156, square: 0.0325, side: 0.0506, front: 0.0473 },
        { place: 2.5, girth: { handCircumference: 0.2723 }, ratio: 0.8119, square: 0.0382, side: 0.0422, front: 0.1865 },
        { place: 3, girth: { handCircumference: 0.2508 }, ratio: 0.8249, square: 0.0279, side: 0.0711, front: -0.006 },
        { place: 3.45, girth: { handCircumference: 0.228 }, ratio: 0.8163, square: -0.0078, side: 0.0718, front: -0.0302 },
      ],
      swellings: {
        metacarpalHead: { place: 1.065, direction: 99.4, height: 0.4039, above: 0.194, below: 0.245, width: 47.5 },
        knuckleBack: { place: 2.043, direction: 94.5, height: 0.1828, above: 0.216, below: 0.2, width: 74.8 },
        jointBack: { place: 2.934, direction: 85, height: 0.0895, above: 0.362, below: 0.267, width: 52.3 },
        middlePad: { place: 2.516, direction: 274.7, height: 0.326, above: 0.274, below: 0.365, width: 81.8 },
        tipPad: { place: 3.499, direction: 269, height: 0.005, above: 0.343, below: 0.345, width: 46.8 },
        nailBed: { place: 3.651, direction: 94, height: -0.4282, above: 0.289, below: 0.304, width: 91.6 },
      },
      reach: { from: 0.7, root: 0.7, to: 4, depth: 0, near: 0, round: [{ from: 1.15, to: 0.7, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  ring: {
    joints: ["leftHand", "leftRingProximal", "leftRingIntermediate", "leftRingDistal"],
    roll: 4.5,
    tip: { along: 0.8398, side: 0, front: 0.0337 },
    nail: { from: 0.47, to: 0.92, breadth: 0.7 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.6716 }, ratio: 1.0256, square: 0.003, side: 0.4229, front: -0.0312 },
        { place: 1.1, girth: { handCircumference: 0.4249 }, ratio: 0.765, square: 0.15, side: 0.2465, front: -0.3248 },
        { place: 1.55, girth: { handCircumference: 0.299 }, ratio: 0.902, square: 0.0599, side: 0.0688, front: -0.2103 },
        { place: 2, girth: { handCircumference: 0.3031 }, ratio: 0.9495, square: 0.0293, side: -0.0308, front: 0.0099 },
        { place: 2.5, girth: { handCircumference: 0.2534 }, ratio: 0.8182, square: 0.0244, side: -0.0768, front: 0.1364 },
        { place: 3, girth: { handCircumference: 0.2317 }, ratio: 0.8014, square: 0.011, side: -0.0887, front: -0.0659 },
        { place: 3.45, girth: { handCircumference: 0.2096 }, ratio: 0.81, square: -0.0133, side: -0.0416, front: -0.0701 },
      ],
      swellings: {
        metacarpalHead: { place: 1.189, direction: 88.7, height: 0.3985, above: 0.218, below: 0.467, width: 39.9 },
        knuckleBack: { place: 2.045, direction: 72.7, height: 0.1575, above: 0.291, below: 0.192, width: 60.1 },
        jointBack: { place: 2.927, direction: 86.8, height: 0.2211, above: 0.412, below: 0.284, width: 71.6 },
        middlePad: { place: 2.563, direction: 264.3, height: 0.3022, above: 0.291, below: 0.362, width: 81.7 },
        tipPad: { place: 3.502, direction: 267.5, height: 0.0205, above: 0.324, below: 0.337, width: 48.1 },
        nailBed: { place: 3.666, direction: 101, height: -0.3925, above: 0.255, below: 0.284, width: 89.7 },
      },
      reach: { from: 0.7, root: 0.7, to: 4, depth: 0, near: 0, round: [{ from: 1.15, to: 0.7, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  pinky: {
    joints: ["leftHand", "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal"],
    roll: -10,
    tip: { along: 1.0565, side: 0, front: -0.0906 },
    nail: { from: 0.51, to: 0.92, breadth: 0.68 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.2982 }, ratio: 0.8333, square: -0.0148, side: 0.1508, front: 0.131 },
        { place: 1.1, girth: { handCircumference: 0.3022 }, ratio: 0.817, square: 0.0033, side: 0.0605, front: 0.1733 },
        { place: 1.55, girth: { handCircumference: 0.2657 }, ratio: 0.9953, square: -0.0056, side: -0.0052, front: 0.1087 },
        { place: 2, girth: { handCircumference: 0.2533 }, ratio: 0.8988, square: 0.0145, side: -0.0886, front: -0.0123 },
        { place: 2.5, girth: { handCircumference: 0.2302 }, ratio: 0.8615, square: 0.0131, side: -0.1153, front: 0.0145 },
        { place: 3, girth: { handCircumference: 0.211 }, ratio: 0.7923, square: 0.0332, side: -0.0877, front: -0.0754 },
        { place: 3.45, girth: { handCircumference: 0.1982 }, ratio: 0.8148, square: 0.0004, side: -0.0066, front: -0.1667 },
      ],
      swellings: {
        metacarpalHead: { place: 0.965, direction: 95.6, height: 0.266, above: 0.189, below: 0.246, width: 71.7 },
        knuckleBack: { place: 2.064, direction: 75.7, height: 0.1517, above: 0.21, below: 0.257, width: 51.4 },
        jointBack: { place: 2.975, direction: 87.8, height: 0.1753, above: 0.372, below: 0.276, width: 51.3 },
        middlePad: { place: 2.506, direction: 258.7, height: 0.2013, above: 0.278, below: 0.36, width: 74.3 },
        tipPad: { place: 3.498, direction: 279.4, height: 0.0674, above: 0.312, below: 0.33, width: 51.6 },
        nailBed: { place: 3.644, direction: 84.9, height: -0.3716, above: 0.181, below: 0.301, width: 87.5 },
      },
      reach: { from: 0.7, root: 0.7, to: 4, depth: 0, near: 0, round: [{ from: 1.15, to: 0.7, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
};
