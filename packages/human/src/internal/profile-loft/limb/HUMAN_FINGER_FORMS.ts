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
        { place: 0, girth: { handCircumference: 0.6826 }, ratio: 1.0015, square: -0.0282, side: -0.3581, front: -0.6464 },
        { place: 0.5, girth: { handCircumference: 0.5666 }, ratio: 1.0081, square: -0.0215, side: -0.0031, front: -0.2762 },
        { place: 1, girth: { handCircumference: 0.4072 }, ratio: 0.8754, square: 0.0256, side: 0.2013, front: -0.3546 },
        { place: 1.5, girth: { handCircumference: 0.3053 }, ratio: 0.792, square: 0.0137, side: 0.0033, front: -0.1421 },
        { place: 2, girth: { handCircumference: 0.318 }, ratio: 0.8276, square: 0.0195, side: -0.0124, front: -0.5911 },
        { place: 2.45, girth: { handCircumference: 0.2749 }, ratio: 0.8229, square: -0.0095, side: 0.1292, front: -0.4804 },
      ],
      swellings: {
        knuckleBack: { place: 0.9673, direction: 102.2398, height: 0.499, above: 0.2983, below: 0.377, width: 72.187 },
        jointBack: { place: 1.9553, direction: 81.725, height: 0.5386, above: 0.4418, below: 0.4038, width: 79.6317 },
        proximalPad: { place: 0.7774, direction: 232.8911, height: 0.3345, above: 0.0616, below: 0.5622, width: 40.6589 },
        middlePad: { place: 1.4417, direction: 276.7365, height: 0.3721, above: 0.283, below: 0.3298, width: 60.8408 },
        tipPad: { place: 2.5468, direction: 218.9812, height: 0.1616, above: 0.3853, below: 0.4066, width: 51.5772 },
        nailBed: { place: 2.7521, direction: 104.7179, height: -0.5765, above: 0.3964, below: 0.2035, width: 114.7737 },
        tipSide: { place: 2.4882, direction: 356.3714, height: 0.1038, above: 0.3971, below: 0.3834, width: 38.7609 },
      },
      reach: { from: -0.4, root: -0.1, to: 3, depth: 0.2, near: 0, band: { from: -0.1, to: 0.45 }, round: [{ from: -0.1, to: -0.4, power: 2 }, { from: 2.38, to: 3, power: 2.3 }] },
    },
  },
  index: {
    joints: ["leftHand", "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    roll: 14.7,
    tip: { along: 0.8962, side: 0, front: -0.0501 },
    nail: { from: 0.48, to: 0.93, breadth: 0.63 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.3961 }, ratio: 0.772, square: 0.1376, side: 0.5946, front: -0.209 },
        { place: 1.1, girth: { handCircumference: 0.3872 }, ratio: 0.8108, square: 0.0163, side: 0.2063, front: -0.3208 },
        { place: 1.55, girth: { handCircumference: 0.3117 }, ratio: 0.8766, square: 0.0256, side: 0.0714, front: 0.0457 },
        { place: 2, girth: { handCircumference: 0.3004 }, ratio: 0.8015, square: 0.0348, side: 0.1049, front: -0.0305 },
        { place: 2.5, girth: { handCircumference: 0.2623 }, ratio: 0.8401, square: 0.0194, side: 0.1433, front: -0.0528 },
        { place: 3, girth: { handCircumference: 0.2424 }, ratio: 0.8658, square: 0.0103, side: 0.1774, front: -0.0541 },
        { place: 3.45, girth: { handCircumference: 0.2197 }, ratio: 0.8373, square: -0.0155, side: 0.1924, front: -0.098 },
      ],
      swellings: {
        metacarpalHead: { place: 1.0778, direction: 87.5942, height: 0.6072, above: 0.2088, below: 0.2918, width: 62.0754 },
        knuckleBack: { place: 2.0458, direction: 93.4443, height: 0.2298, above: 0.2173, below: 0.2442, width: 73.608 },
        jointBack: { place: 2.9809, direction: 84.5492, height: 0.0018, above: 0.3102, below: 0.267, width: 43.5113 },
        proximalPad: { place: 1.6701, direction: 274.2615, height: 0.2082, above: 0.1925, below: 0.3119, width: 83.3354 },
        middlePad: { place: 2.4142, direction: 258.3995, height: 0.0959, above: 0.2405, below: 0.2567, width: 64.6297 },
        tipPad: { place: 3.4905, direction: 263.2239, height: 0.0411, above: 0.3817, below: 0.3496, width: 44.8219 },
        nailBed: { place: 3.6315, direction: 105.8634, height: -0.4044, above: 0.3144, below: 0.3465, width: 101.8305 },
        tipSide: { place: 3.4949, direction: 0.0988, height: 0.0817, above: 0.4146, below: 0.3747, width: 36.773 },
        tipSideFar: { place: 3.5563, direction: 214.66, height: 0.1924, above: 0.5759, below: 0.5153, width: 37.027 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.1, near: 0, band: { from: 0.66, to: 1.1 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  middle: {
    joints: ["leftHand", "leftMiddleProximal", "leftMiddleIntermediate", "leftMiddleDistal"],
    roll: 3.2,
    tip: { along: 0.7888, side: 0, front: -0.0983 },
    nail: { from: 0.47, to: 0.94, breadth: 0.65 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4161 }, ratio: 0.8864, square: 0.0206, side: 0.0411, front: -0.058 },
        { place: 1.1, girth: { handCircumference: 0.2853 }, ratio: 0.8103, square: -0.0144, side: 0.1138, front: -0.1038 },
        { place: 1.55, girth: { handCircumference: 0.3049 }, ratio: 1.009, square: 0.0123, side: 0.0183, front: -0.1188 },
        { place: 2, girth: { handCircumference: 0.3147 }, ratio: 0.9084, square: 0.0333, side: 0.0495, front: 0.0469 },
        { place: 2.5, girth: { handCircumference: 0.2718 }, ratio: 0.8119, square: 0.0382, side: 0.0412, front: 0.1615 },
        { place: 3, girth: { handCircumference: 0.2508 }, ratio: 0.8209, square: 0.0307, side: 0.0694, front: -0.0132 },
        { place: 3.45, girth: { handCircumference: 0.2268 }, ratio: 0.8126, square: -0.0088, side: 0.0718, front: -0.0366 },
      ],
      swellings: {
        metacarpalHead: { place: 1.124, direction: 92.3126, height: 0.4415, above: 0.1717, below: 0.2856, width: 55.4479 },
        knuckleBack: { place: 2.0448, direction: 93.4336, height: 0.204, above: 0.2158, below: 0.2113, width: 77.0705 },
        jointBack: { place: 2.9245, direction: 83.8383, height: 0.104, above: 0.3932, below: 0.2915, width: 56.2951 },
        middlePad: { place: 2.5061, direction: 275.2985, height: 0.2914, above: 0.2892, below: 0.3608, width: 82.6305 },
        tipPad: { place: 3.4991, direction: 268.8533, height: 0.0089, above: 0.3428, below: 0.3445, width: 46.943 },
        nailBed: { place: 3.6426, direction: 95.1478, height: -0.3781, above: 0.2901, below: 0.313, width: 93.5942 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.1, near: 0, band: { from: 0.66, to: 1.1 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  ring: {
    joints: ["leftHand", "leftRingProximal", "leftRingIntermediate", "leftRingDistal"],
    roll: 4.5,
    tip: { along: 0.8398, side: 0, front: 0.0337 },
    nail: { from: 0.47, to: 0.92, breadth: 0.7 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.4512 }, ratio: 0.9746, square: 0.0951, side: 0.3111, front: -0.4182 },
        { place: 1.1, girth: { handCircumference: 0.338 }, ratio: 0.8876, square: 0.15, side: 0.0317, front: -0.4912 },
        { place: 1.55, girth: { handCircumference: 0.2887 }, ratio: 0.9268, square: 0.0599, side: 0.0404, front: -0.1732 },
        { place: 2, girth: { handCircumference: 0.302 }, ratio: 0.9639, square: 0.0276, side: -0.0335, front: 0.0183 },
        { place: 2.5, girth: { handCircumference: 0.2532 }, ratio: 0.7893, square: 0.0293, side: -0.0751, front: 0.138 },
        { place: 3, girth: { handCircumference: 0.2316 }, ratio: 0.792, square: 0.0137, side: -0.0916, front: -0.0796 },
        { place: 3.45, girth: { handCircumference: 0.2082 }, ratio: 0.8104, square: -0.014, side: -0.0433, front: -0.0805 },
      ],
      swellings: {
        metacarpalHead: { place: 1.0594, direction: 87.7418, height: 0.5841, above: 0.2853, below: 0.4935, width: 38.2645 },
        knuckleBack: { place: 2.0567, direction: 70.3546, height: 0.1432, above: 0.3066, below: 0.1863, width: 59.7623 },
        jointBack: { place: 2.9132, direction: 86.3166, height: 0.2565, above: 0.442, below: 0.3239, width: 74.8743 },
        middlePad: { place: 2.5656, direction: 263.6192, height: 0.3336, above: 0.2942, below: 0.3534, width: 79.2691 },
        tipPad: { place: 3.5023, direction: 266.7031, height: 0.0159, above: 0.321, below: 0.3343, width: 48.8216 },
        nailBed: { place: 3.6617, direction: 102.8193, height: -0.3447, above: 0.266, below: 0.2948, width: 91.3644 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.1, near: 0, band: { from: 0.66, to: 1.1 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
  pinky: {
    joints: ["leftHand", "leftLittleProximal", "leftLittleIntermediate", "leftLittleDistal"],
    roll: -10,
    tip: { along: 1.0565, side: 0, front: -0.0906 },
    nail: { from: 0.51, to: 0.92, breadth: 0.68 },
    skin: {
      stations: [
        { place: 0.75, girth: { handCircumference: 0.2877 }, ratio: 0.7298, square: 0.0032, side: 0.0558, front: -0.0101 },
        { place: 1.1, girth: { handCircumference: 0.2734 }, ratio: 0.8312, square: -0.0111, side: -0.0417, front: 0.2803 },
        { place: 1.55, girth: { handCircumference: 0.2664 }, ratio: 0.9754, square: -0.0072, side: -0.0002, front: 0.1077 },
        { place: 2, girth: { handCircumference: 0.2529 }, ratio: 0.9095, square: 0.011, side: -0.0887, front: -0.0037 },
        { place: 2.5, girth: { handCircumference: 0.2308 }, ratio: 0.8534, square: 0.0127, side: -0.1116, front: -0.0058 },
        { place: 3, girth: { handCircumference: 0.2114 }, ratio: 0.785, square: 0.0334, side: -0.0876, front: -0.0847 },
        { place: 3.45, girth: { handCircumference: 0.1973 }, ratio: 0.8104, square: -0.001, side: -0.0076, front: -0.1689 },
      ],
      swellings: {
        metacarpalHead: { place: 0.981, direction: 94.7456, height: 0.2846, above: 0.1792, below: 0.2819, width: 74.2288 },
        knuckleBack: { place: 2.0688, direction: 73.4254, height: 0.1439, above: 0.1997, below: 0.2557, width: 55.4025 },
        jointBack: { place: 2.9777, direction: 88.5905, height: 0.1984, above: 0.4132, below: 0.2893, width: 55.7767 },
        middlePad: { place: 2.5007, direction: 257.8864, height: 0.1782, above: 0.2835, below: 0.3619, width: 75.1042 },
        tipPad: { place: 3.4986, direction: 283.7736, height: 0.0747, above: 0.3107, below: 0.3265, width: 52.6222 },
        nailBed: { place: 3.6396, direction: 84.1658, height: -0.3557, above: 0.1839, below: 0.3048, width: 89.3518 },
      },
      reach: { from: 0.62, root: 0.85, to: 4, depth: 0.1, near: 0, band: { from: 0.66, to: 1.1 }, round: [{ from: 0.85, to: 0.62, power: 2 }, { from: 3.38, to: 4, power: 2.3 }] },
    },
  },
};
