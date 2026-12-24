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
        { place: 0.82, girth: { ballOfFootCircumference: 0.5032 }, ratio: 0.9858, square: -0.0531, side: -0.2742, front: -0.0521 },
        { place: 0.912, girth: { ballOfFootCircumference: 0.5175 }, ratio: 0.9027, square: 0.0181, side: -0.2605, front: -0.1034 },
        { place: 1.565, girth: { ballOfFootCircumference: 0.4228 }, ratio: 0.9365, square: 0.0022, side: -0.2102, front: -0.2222 },
        { place: 2.058, girth: { ballOfFootCircumference: 0.3362 }, ratio: 0.9656, square: 0.006, side: -0.0106, front: -0.2594 },
        { place: 2.257, girth: { ballOfFootCircumference: 0.3443 }, ratio: 0.9097, square: 0, side: -0.0381, front: -0.295 },
        { place: 2.594, girth: { ballOfFootCircumference: 0.313 }, ratio: 0.8798, square: -0.0267, side: -0.0752, front: -0.1958 },
      ],
      swellings: {
        metatarsalHead: { place: 1.004, direction: 91.1421, height: 0.3399, above: 0.2517, below: 0.4135, width: 44.4125 },
        jointBack: { place: 2.0955, direction: 105.4782, height: 0.0817, above: 0.3543, below: 0.2794, width: 55.7287 },
        middlePad: { place: 1.6539, direction: 223.5819, height: 0.4141, above: 0.2902, below: 0.4045, width: 25.9894 },
        nailBed: { place: 2.7217, direction: 72.1347, height: -0.3134, above: 0.2948, below: 0.1807, width: 99.2626 },
        tipSide: { place: 2.5015, direction: 339.0157, height: 0.1797, above: 1, below: 0.3832, width: 33.059 },
        tipSideFar: { place: 2.683, direction: 221.0768, height: 0.1957, above: 0.5901, below: 0.5279, width: 31.5176 },
      },
      reach: { from: 0.62, root: 0.9, to: 3, depth: 0.1, near: 0, band: { from: 0.64, to: 1.08 }, round: [{ from: 0.74, to: 0.62, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  indextoe: {
    joints: ["leftCalcaneus", "leftToe2Proximal", "leftToe2Intermediate"],
    roll: -2.6,
    tip: { along: 1.4384, side: -0.1688, front: -0.1615 },
    nail: { from: 0.64, to: 0.965, breadth: 0.873 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3696 }, ratio: 0.7742, square: -0.0252, side: -0.3485, front: 0.4745 },
        { place: 1.223, girth: { ballOfFootCircumference: 0.4832 }, ratio: 0.6234, square: 0.019, side: -0.3731, front: -0.1419 },
        { place: 1.784, girth: { ballOfFootCircumference: 0.3306 }, ratio: 0.9521, square: 0.0217, side: -0.422, front: -0.332 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.2402 }, ratio: 0.8531, square: 0.0711, side: -0.4603, front: -0.6385 },
        { place: 2.602, girth: { ballOfFootCircumference: 0.2365 }, ratio: 0.7441, square: 0.0543, side: -0.3276, front: -0.4391 },
      ],
      swellings: {
        metatarsalHead: { place: 0.9903, direction: 86.2574, height: 0.0523, above: 0.2025, below: 0.2717, width: 41.8954 },
        jointBack: { place: 2.2832, direction: 92.6237, height: 0.6973, above: 0.3777, below: 0.4591, width: 54.4564 },
        middlePad: { place: 1.848, direction: 250.5961, height: 0.3173, above: 0.2748, below: 0.2194, width: 72.9106 },
        tipPad: { place: 2.6154, direction: 279.8419, height: 0.0749, above: 0.1805, below: 0.1648, width: 45.4271 },
        nailBed: { place: 2.8024, direction: 86.2634, height: -0.3851, above: 0.2248, below: 0.1379, width: 84.6848 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.1, near: 0, band: { from: 0.8, to: 1.04 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  middletoe: {
    joints: ["leftCalcaneus", "leftToe3Proximal", "leftToe3Intermediate"],
    roll: -2.8,
    tip: { along: 1.3452, side: -0.2412, front: -0.1772 },
    nail: { from: 0.643, to: 0.967, breadth: 0.887 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3088 }, ratio: 0.8325, square: 0.0338, side: -0.4649, front: 0.1966 },
        { place: 1.291, girth: { ballOfFootCircumference: 0.4542 }, ratio: 0.4496, square: -0.103, side: -0.0981, front: -0.0953 },
        { place: 1.791, girth: { ballOfFootCircumference: 0.3165 }, ratio: 1.1115, square: -0.0114, side: -0.3031, front: -0.5367 },
        { place: 2.265, girth: { ballOfFootCircumference: 0.2146 }, ratio: 1.0948, square: 0.076, side: -0.7145, front: -0.5536 },
        { place: 2.604, girth: { ballOfFootCircumference: 0.2049 }, ratio: 0.9389, square: 0.0403, side: -0.4793, front: -0.3744 },
      ],
      swellings: {
        metatarsalHead: { place: 0.997, direction: 91.8728, height: 0.0336, above: 0.1982, below: 0.2394, width: 47.0959 },
        jointBack: { place: 2.2351, direction: 79.5031, height: 0.4209, above: 0.4526, below: 0.3375, width: 44.156 },
        middlePad: { place: 1.6385, direction: 212.6324, height: 0.4152, above: 0.3416, below: 0.244, width: 25.061 },
        tipPad: { place: 2.5503, direction: 258.9273, height: 0.1114, above: 0.2427, below: 0.2224, width: 41.7966 },
        nailBed: { place: 2.7743, direction: 105.0493, height: -0.3884, above: 0.1887, below: 0.1724, width: 95.5495 },
        tipSide: { place: 2.4891, direction: 358.6645, height: 0.077, above: 0.2148, below: 0.1798, width: 51.6464 },
        tipSideFar: { place: 2.8002, direction: 215.6346, height: 0.1686, above: 0.2413, below: 0.3739, width: 34.4254 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.1, near: 0, band: { from: 0.8, to: 1.04 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  ringtoe: {
    joints: ["leftCalcaneus", "leftToe4Proximal", "leftToe4Intermediate"],
    roll: -6.3,
    tip: { along: 1.4259, side: -0.2138, front: -0.4723 },
    nail: { from: 0.598, to: 0.933, breadth: 0.818 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.3402 }, ratio: 0.9546, square: 0.0087, side: -0.99, front: -0.6466 },
        { place: 1.228, girth: { ballOfFootCircumference: 0.3664 }, ratio: 0.8174, square: 0.03, side: -0.1909, front: -0.5203 },
        { place: 1.795, girth: { ballOfFootCircumference: 0.2775 }, ratio: 1.1114, square: 0.023, side: -0.3592, front: -0.5512 },
        { place: 2.288, girth: { ballOfFootCircumference: 0.2004 }, ratio: 1.3021, square: 0.0264, side: -0.9283, front: -0.4425 },
        { place: 2.607, girth: { ballOfFootCircumference: 0.1938 }, ratio: 1.0969, square: 0.0135, side: -0.5977, front: -0.3267 },
      ],
      swellings: {
        metatarsalHead: { place: 1.0475, direction: 90.2366, height: 0.1715, above: 0.1851, below: 0.2807, width: 49.623 },
        jointBack: { place: 2.2605, direction: 52.7746, height: 0.3288, above: 0.3057, below: 0.2299, width: 33.8998 },
        middlePad: { place: 1.8717, direction: 273.2494, height: 0.3647, above: 0.3061, below: 0.441, width: 60.619 },
        tipPad: { place: 2.6433, direction: 275.5783, height: 0.057, above: 0.1891, below: 0.2128, width: 52.4044 },
        nailBed: { place: 2.8249, direction: 95.7284, height: -0.5065, above: 0.2304, below: 0.1361, width: 84.446 },
        tipSide: { place: 2.4972, direction: 16.104, height: 0.2773, above: 0.1708, below: 0.231, width: 47.9388 },
        tipSideFar: { place: 2.6853, direction: 201.5741, height: 0.0969, above: 0.3277, below: 0.2857, width: 36.8138 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.1, near: 0, band: { from: 0.8, to: 1.04 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
  littletoe: {
    joints: ["leftCalcaneus", "leftToe5Proximal", "leftToe5Intermediate"],
    roll: 6.5,
    tip: { along: 1.9891, side: -0.3302, front: -0.62 },
    nail: { from: 0.607, to: 0.922, breadth: 0.756 },
    skin: {
      stations: [
        { place: 0.82, girth: { ballOfFootCircumference: 0.2482 }, ratio: 1.0047, square: -0.0403, side: -1.2582, front: -1.5969 },
        { place: 1.404, girth: { ballOfFootCircumference: 0.2635 }, ratio: 1.0799, square: -0.0141, side: -0.3009, front: -0.9581 },
        { place: 1.995, girth: { ballOfFootCircumference: 0.2351 }, ratio: 1.1313, square: 0.0226, side: -0.4315, front: -0.8663 },
        { place: 2.372, girth: { ballOfFootCircumference: 0.1936 }, ratio: 1.5334, square: 0.0699, side: -0.6199, front: -0.6633 },
        { place: 2.647, girth: { ballOfFootCircumference: 0.186 }, ratio: 1.343, square: 0.0502, side: -0.3423, front: -0.5113 },
      ],
      swellings: {
        metatarsalHead: { place: 1.0262, direction: 86.8227, height: 0.1366, above: 0.203, below: 0.2696, width: 36.5066 },
        middlePad: { place: 1.9692, direction: 281.5643, height: 0.2318, above: 0.476, below: 0.3337, width: 55.7827 },
        tipPad: { place: 2.6972, direction: 267.9428, height: -0.0604, above: 0.2162, below: 0.2306, width: 50.3399 },
        nailBed: { place: 2.8298, direction: 95.3191, height: -0.4293, above: 0.1688, below: 0.1852, width: 76.0372 },
        tipSide: { place: 2.707, direction: 331.3469, height: 0.0984, above: 0.1474, below: 0.2411, width: 39.3435 },
        tipSideFar: { place: 2.6539, direction: 179.5421, height: 0.1719, above: 0.4532, below: 0.2438, width: 39.4469 },
      },
      reach: { from: 0.78, root: 0.9, to: 3, depth: 0.1, near: 0, band: { from: 0.8, to: 1.04 }, round: [{ from: 0.9, to: 0.78, power: 2 }, { from: 2.55, to: 3, power: 2.3 }] },
    },
  },
};
