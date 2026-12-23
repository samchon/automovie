import type { IHumanDigitForm } from "./IHumanDigitForm";

/**
 * Toes of the left foot round their free joints.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted. Their roots lie inside the foot and are as thick as the
 * toes before them, which the fit cannot see: set by hand.
 */
export const HUMAN_TOE_FORMS: Readonly<Record<string, IHumanDigitForm>> = {
  bigtoe: {
    joints: ["leftHalluxProximal", "leftHalluxDistal"],
    roll: 0,
    tip: { along: 0.8839, side: -0.128, front: 0.018 },
    nail: { from: 0.397, to: 0.946, breadth: 0.863 },
    skin: {
      stations: [
        { place: -0.5, girth: { ballOfFootCircumference: 0.41 }, ratio: 0.8879, square: -0.0161, side: -0.4, front: -0.388 },
        { place: 0.2, girth: { ballOfFootCircumference: 0.3991 }, ratio: 0.8879, square: -0.0161, side: -0.5153, front: -0.388 },
        { place: 0.75, girth: { ballOfFootCircumference: 0.3404 }, ratio: 0.8062, square: 0.075, side: -0.2466, front: -0.4769 },
        { place: 1, girth: { ballOfFootCircumference: 0.3452 }, ratio: 0.8139, square: 0.0744, side: -0.2113, front: -0.5168 },
        { place: 1.45, girth: { ballOfFootCircumference: 0.3242 }, ratio: 0.9001, square: 0.0518, side: -0.1798, front: -0.3514 },
      ],
      swellings: {
        jointBack: { place: 0.929, direction: 92.9, height: 0.2264, above: 0.5, below: 0.354, width: 39.9 },
        middlePad: { place: 0.512, direction: 250, height: 0.047, above: 0.262, below: 0.431, width: 37.1 },
        nailBed: { place: 1.567, direction: 79, height: -0.1693, above: 0.307, below: 0.208, width: 64 },
        tipSide: { place: 1.468, direction: 350.4, height: 0.1801, above: 0.699, below: 0.522, width: 29.1 },
        tipSideFar: { place: 1.506, direction: 200, height: 0.1548, above: 0.605, below: 0.54, width: 42.1 },
      },
      reach: { from: -0.6, root: -0.6, to: 2, depth: 0, near: 0, round: [{ from: 0, to: -0.6, power: 2.3 }, { from: 1.38, to: 2, power: 2.3 }] },
    },
  },
  indextoe: {
    joints: ["leftToe2Proximal", "leftToe2Intermediate"],
    roll: 0,
    tip: { along: 0.8765, side: 0.0367, front: -0.1149 },
    nail: { from: 0.445, to: 0.943, breadth: 0.835 },
    skin: {
      stations: [
        { place: 0, girth: { ballOfFootCircumference: 0.33 }, ratio: 0.7115, square: 0.0071, side: -0.06, front: -0.33 },
        { place: 0.5, girth: { ballOfFootCircumference: 0.3295 }, ratio: 0.7115, square: -0.0619, side: -0.1615, front: -0.4843 },
        { place: 1, girth: { ballOfFootCircumference: 0.2522 }, ratio: 0.9272, square: 0.0776, side: -0.1083, front: -0.5919 },
        { place: 1.45, girth: { ballOfFootCircumference: 0.2463 }, ratio: 0.8544, square: 0.068, side: -0.0194, front: -0.3979 },
      ],
      swellings: {
        jointBack: { place: 0.995, direction: 84.8, height: 0.3086, above: 0.308, below: 0.427, width: 42.2 },
        middlePad: { place: 0.499, direction: 269.2, height: 0.0135, above: 0.35, below: 0.341, width: 45.4 },
        tipPad: { place: 1.495, direction: 274.6, height: 0.0644, above: 0.29, below: 0.257, width: 51.4 },
        nailBed: { place: 1.615, direction: 84.4, height: -0.1622, above: 0.229, below: 0.203, width: 61.8 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.2, to: -0.2, power: 2.3 }, { from: 1.38, to: 2, power: 2.3 }] },
    },
  },
  middletoe: {
    joints: ["leftToe3Proximal", "leftToe3Intermediate"],
    roll: 0,
    tip: { along: 0.9476, side: 0.1252, front: -0.0171 },
    nail: { from: 0.447, to: 0.953, breadth: 0.76 },
    skin: {
      stations: [
        { place: 0, girth: { ballOfFootCircumference: 0.29 }, ratio: 0.8, square: 0.0103, side: 0.05, front: -0.33 },
        { place: 0.5, girth: { ballOfFootCircumference: 0.287 }, ratio: 0.8673, square: -0.074, side: 0.0749, front: -0.4543 },
        { place: 1, girth: { ballOfFootCircumference: 0.2297 }, ratio: 1.0477, square: 0.0419, side: 0.0403, front: -0.4746 },
        { place: 1.45, girth: { ballOfFootCircumference: 0.2136 }, ratio: 1.1201, square: 0.0583, side: 0.0594, front: -0.3418 },
      ],
      swellings: {
        jointBack: { place: 0.976, direction: 75.1, height: 0.2772, above: 0.35, below: 0.351, width: 40.7 },
        middlePad: { place: 0.509, direction: 263, height: 0.2522, above: 0.35, below: 0.287, width: 52.7 },
        tipPad: { place: 1.494, direction: 268, height: 0.0287, above: 0.352, below: 0.347, width: 46.9 },
        nailBed: { place: 1.608, direction: 98.5, height: -0.2849, above: 0.196, below: 0.311, width: 56.5 },
        tipSide: { place: 1.488, direction: 358.6, height: 0.1007, above: 0.393, below: 0.331, width: 41.3 },
        tipSideFar: { place: 1.512, direction: 200, height: 0.222, above: 0.39, below: 0.487, width: 40.4 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.2, to: -0.2, power: 2.3 }, { from: 1.38, to: 2, power: 2.3 }] },
    },
  },
  ringtoe: {
    joints: ["leftToe4Proximal", "leftToe4Intermediate"],
    roll: 0,
    tip: { along: 0.8844, side: 0.2035, front: -0.2138 },
    nail: { from: 0.44, to: 0.96, breadth: 0.753 },
    skin: {
      stations: [
        { place: 0, girth: { ballOfFootCircumference: 0.26 }, ratio: 1, square: -0.0024, side: 0.08, front: -0.35 },
        { place: 0.5, girth: { ballOfFootCircumference: 0.2564 }, ratio: 1.0281, square: -0.0086, side: 0.1643, front: -0.5265 },
        { place: 1, girth: { ballOfFootCircumference: 0.2043 }, ratio: 1.182, square: 0.0667, side: 0.0105, front: -0.6023 },
        { place: 1.45, girth: { ballOfFootCircumference: 0.194 }, ratio: 1.1272, square: 0.0606, side: 0.0741, front: -0.5128 },
      ],
      swellings: {
        jointBack: { place: 1, direction: 70, height: 0.2842, above: 0.292, below: 0.396, width: 35 },
        middlePad: { place: 0.507, direction: 275.7, height: 0.2457, above: 0.35, below: 0.401, width: 48.6 },
        tipPad: { place: 1.503, direction: 270, height: 0.0858, above: 0.32, below: 0.323, width: 47.7 },
        nailBed: { place: 1.602, direction: 98.4, height: -0.1374, above: 0.234, below: 0.348, width: 46 },
        tipSide: { place: 1.488, direction: 4.7, height: 0.1577, above: 0.351, below: 0.318, width: 46.3 },
        tipSideFar: { place: 1.502, direction: 192.2, height: 0.158, above: 0.436, below: 0.425, width: 34.8 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.2, to: -0.2, power: 2.3 }, { from: 1.38, to: 2, power: 2.3 }] },
    },
  },
  littletoe: {
    joints: ["leftToe5Proximal", "leftToe5Intermediate"],
    roll: 0,
    tip: { along: 1.0866, side: 0.1477, front: -0.294 },
    nail: { from: 0.39, to: 0.956, breadth: 0.699 },
    skin: {
      stations: [
        { place: 0, girth: { ballOfFootCircumference: 0.225 }, ratio: 1.3, square: -0.0013, side: 0.06, front: -0.25 },
        { place: 0.5, girth: { ballOfFootCircumference: 0.2194 }, ratio: 1.3041, square: 0.0419, side: 0.1643, front: -0.3339 },
        { place: 1, girth: { ballOfFootCircumference: 0.1956 }, ratio: 1.4008, square: 0.0674, side: -0.0407, front: -0.3211 },
        { place: 1.45, girth: { ballOfFootCircumference: 0.1828 }, ratio: 1.2991, square: 0.0763, side: 0.0034, front: -0.3185 },
      ],
      swellings: {
        middlePad: { place: 0.51, direction: 252.8, height: 0.5034, above: 0.35, below: 0.4, width: 56.1 },
        tipPad: { place: 1.5, direction: 276.6, height: 0.1018, above: 0.363, below: 0.358, width: 48.5 },
        nailBed: { place: 1.611, direction: 89.9, height: -0.1212, above: 0.184, below: 0.403, width: 45.7 },
        tipSide: { place: 1.502, direction: 359.1, height: 0.0326, above: 0.314, below: 0.344, width: 41.6 },
        tipSideFar: { place: 1.5, direction: 185, height: 0.1821, above: 0.428, below: 0.39, width: 37.1 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.2, to: -0.2, power: 2.3 }, { from: 1.38, to: 2, power: 2.3 }] },
    },
  },
};
