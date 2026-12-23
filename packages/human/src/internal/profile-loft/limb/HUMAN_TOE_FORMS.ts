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
    tip: { along: 1.1483, side: -0.145, front: 0.1006 },
    nail: { from: 0.397, to: 0.946, breadth: 0.863 },
    skin: {
      stations: [
        { place: -0.088, girth: { ballOfFootCircumference: 0.4442 }, ratio: 0.8077, square: 0.0166, side: -0.1428, front: -0.2971 },
        { place: 0.565, girth: { ballOfFootCircumference: 0.42 }, ratio: 0.9452, square: 0.0123, side: -0.2542, front: -0.1928 },
        { place: 1.058, girth: { ballOfFootCircumference: 0.3366 }, ratio: 0.8573, square: 0.0246, side: 0.0137, front: -0.3763 },
        { place: 1.257, girth: { ballOfFootCircumference: 0.3445 }, ratio: 0.8365, square: 0.0388, side: -0.009, front: -0.3933 },
        { place: 1.594, girth: { ballOfFootCircumference: 0.3154 }, ratio: 0.8914, square: 0.025, side: -0.0325, front: -0.2373 },
      ],
      swellings: {
        jointBack: { place: 1.116, direction: 98.3, height: 0.2835, above: 0.281, below: 0.282, width: 51.6 },
        middlePad: { place: 0.779, direction: 216.7, height: 0.3049, above: 0.262, below: 0.386, width: 31.9 },
        nailBed: { place: 1.708, direction: 72.3, height: -0.2637, above: 0.258, below: 0.147, width: 86.1 },
        tipSide: { place: 1.577, direction: 342.9, height: 0.1643, above: 0.761, below: 0.375, width: 29.3 },
        tipSideFar: { place: 1.668, direction: 211.2, height: 0.1436, above: 0.47, below: 0.464, width: 38.5 },
      },
      reach: { from: -0.6, root: -0.6, to: 2, depth: 0, near: 0, round: [{ from: 0.377, to: -0.182, power: 2.3 }, { from: 1.543, to: 2, power: 2.3 }] },
    },
  },
  indextoe: {
    joints: ["leftToe2Proximal", "leftToe2Intermediate"],
    roll: 0,
    tip: { along: 1.435, side: -0.2465, front: -0.2063 },
    nail: { from: 0.445, to: 0.943, breadth: 0.835 },
    skin: {
      stations: [
        { place: 0.223, girth: { ballOfFootCircumference: 0.347 }, ratio: 0.6731, square: -0.0104, side: -0.1865, front: -0.0509 },
        { place: 0.784, girth: { ballOfFootCircumference: 0.3209 }, ratio: 0.8432, square: 0.0179, side: -0.311, front: -0.2936 },
        { place: 1.265, girth: { ballOfFootCircumference: 0.246 }, ratio: 0.8636, square: 0.0908, side: -0.3432, front: -0.6258 },
        { place: 1.602, girth: { ballOfFootCircumference: 0.2368 }, ratio: 0.8001, square: 0.0519, side: -0.1709, front: -0.395 },
      ],
      swellings: {
        jointBack: { place: 1.276, direction: 94.2, height: 0.6691, above: 0.33, below: 0.403, width: 53 },
        middlePad: { place: 0.866, direction: 261.2, height: 0.302, above: 0.217, below: 0.203, width: 54 },
        tipPad: { place: 1.617, direction: 267.6, height: 0.0189, above: 0.197, below: 0.178, width: 52.8 },
        nailBed: { place: 1.739, direction: 96.4, height: -0.2114, above: 0.168, below: 0.166, width: 79.8 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.45, to: -0.002, power: 2.3 }, { from: 1.552, to: 1.998, power: 2.3 }] },
    },
  },
  middletoe: {
    joints: ["leftToe3Proximal", "leftToe3Intermediate"],
    roll: 0,
    tip: { along: 1.3455, side: -0.3019, front: -0.2233 },
    nail: { from: 0.447, to: 0.953, breadth: 0.76 },
    skin: {
      stations: [
        { place: 0.291, girth: { ballOfFootCircumference: 0.3029 }, ratio: 0.7961, square: 0.0058, side: -0.2803, front: -0.1476 },
        { place: 0.791, girth: { ballOfFootCircumference: 0.3037 }, ratio: 0.9596, square: -0.0433, side: -0.2383, front: -0.3282 },
        { place: 1.265, girth: { ballOfFootCircumference: 0.2209 }, ratio: 1.0793, square: 0.0433, side: -0.5215, front: -0.4777 },
        { place: 1.604, girth: { ballOfFootCircumference: 0.2058 }, ratio: 1.0346, square: 0.039, side: -0.3279, front: -0.3461 },
      ],
      swellings: {
        jointBack: { place: 1.279, direction: 84, height: 0.316, above: 0.324, below: 0.275, width: 48.3 },
        middlePad: { place: 0.789, direction: 253.4, height: 0.4445, above: 0.291, below: 0.31, width: 55.2 },
        tipPad: { place: 1.633, direction: 260.2, height: 0.0068, above: 0.251, below: 0.246, width: 47 },
        nailBed: { place: 1.727, direction: 118.8, height: -0.3253, above: 0.163, below: 0.242, width: 73.3 },
        tipSide: { place: 1.534, direction: 348.7, height: 0.0804, above: 0.216, below: 0.187, width: 44.8 },
        tipSideFar: { place: 1.732, direction: 215.5, height: 0.1209, above: 0.267, below: 0.358, width: 39.8 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.493, to: 0.088, power: 2.3 }, { from: 1.554, to: 1.998, power: 2.3 }] },
    },
  },
  ringtoe: {
    joints: ["leftToe4Proximal", "leftToe4Intermediate"],
    roll: 0,
    tip: { along: 1.4192, side: -0.2652, front: -0.5121 },
    nail: { from: 0.44, to: 0.96, breadth: 0.753 },
    skin: {
      stations: [
        { place: 0.228, girth: { ballOfFootCircumference: 0.2692 }, ratio: 0.9915, square: 0.0149, side: -0.2653, front: -0.3185 },
        { place: 0.795, girth: { ballOfFootCircumference: 0.2754 }, ratio: 1.0253, square: -0.0232, side: -0.2528, front: -0.5399 },
        { place: 1.288, girth: { ballOfFootCircumference: 0.2054 }, ratio: 1.2496, square: 0.0918, side: -0.7162, front: -0.6206 },
        { place: 1.607, girth: { ballOfFootCircumference: 0.1955 }, ratio: 1.1143, square: 0.0473, side: -0.3891, front: -0.3946 },
      ],
      swellings: {
        jointBack: { place: 1.281, direction: 71.7, height: 0.3327, above: 0.275, below: 0.238, width: 35.8 },
        middlePad: { place: 0.817, direction: 271.4, height: 0.361, above: 0.364, below: 0.426, width: 59.5 },
        tipPad: { place: 1.622, direction: 270, height: -0.0339, above: 0.222, below: 0.22, width: 47.9 },
        nailBed: { place: 1.836, direction: 113.5, height: -0.5218, above: 0.235, below: 0.168, width: 75.2 },
        tipSide: { place: 1.496, direction: 7.6, height: 0.2641, above: 0.164, below: 0.199, width: 48.5 },
        tipSideFar: { place: 1.699, direction: 204.7, height: 0.0266, above: 0.289, below: 0.29, width: 34.1 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.456, to: 0.001, power: 2.3 }, { from: 1.56, to: 1.988, power: 2.3 }] },
    },
  },
  littletoe: {
    joints: ["leftToe5Proximal", "leftToe5Intermediate"],
    roll: 0,
    tip: { along: 1.9836, side: -0.3611, front: -0.6926 },
    nail: { from: 0.39, to: 0.956, breadth: 0.699 },
    skin: {
      stations: [
        { place: 0.404, girth: { ballOfFootCircumference: 0.231 }, ratio: 1.1652, square: -0.0329, side: -0.3992, front: -0.674 },
        { place: 0.995, girth: { ballOfFootCircumference: 0.232 }, ratio: 1.2531, square: 0.0404, side: -0.4211, front: -0.7814 },
        { place: 1.372, girth: { ballOfFootCircumference: 0.2028 }, ratio: 1.5005, square: 0.0594, side: -0.5505, front: -0.5407 },
        { place: 1.647, girth: { ballOfFootCircumference: 0.1855 }, ratio: 1.3677, square: 0.0415, side: -0.3472, front: -0.4068 },
      ],
      swellings: {
        middlePad: { place: 1.021, direction: 261.8, height: 0.3866, above: 0.523, below: 0.327, width: 62.3 },
        tipPad: { place: 1.667, direction: 267.2, height: -0.054, above: 0.231, below: 0.227, width: 49.5 },
        nailBed: { place: 1.805, direction: 95.4, height: -0.3088, above: 0.135, below: 0.224, width: 63.7 },
        tipSide: { place: 1.688, direction: 329.8, height: 0.1033, above: 0.16, below: 0.239, width: 37.6 },
        tipSideFar: { place: 1.675, direction: 184.4, height: 0.2009, above: 0.333, below: 0.231, width: 42.7 },
      },
      reach: { from: -0.2, root: -0.2, to: 2, depth: 0, near: 0, round: [{ from: 0.649, to: 0.157, power: 2.3 }, { from: 1.604, to: 2, power: 2.3 }] },
    },
  },
};
