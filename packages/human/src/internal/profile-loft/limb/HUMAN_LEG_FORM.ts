import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Leg from the tape of the thigh into the foot round the femur and the shank. Above that tape
 * `layHumanThigh` leads it into the hip.
 *
 * Each row is one named bone, muscle, pad of fat or fold, and its height a share
 * of the size of that tissue. ESTIMATE: the places start from anatomy and were
 * fitted, inside the range of each bone or muscle, to the skin of one woman. The
 * layer of fat follows ultrasound and MRI of adults: women of normal weight carry
 * 17.5 mm on the abdomen, 15.5 on the thigh and 14.5 behind the upper arm, men
 * 12.3 and 6.3 on the first two
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC11869708/).
 *
 * The middles of the condyles and of the ankle bones are what defines the joints of the
 * knee and the ankle, so the sections there lie on the joints. The breadth over the ankle
 * bones is taken over the skin, and their marks only round its sides. The outer one lies
 * a centimetre lower and farther back.
 */
export const HUMAN_LEG_FORM: IHumanLimbForm = {
  stations: [
    // The ratio is that of a thigh as deep as broad over its muscles. `shapeHumanFold` takes the section to the person's own.
    { place: 0.252, girth: { thighCircumference: 1 }, ratio: 0.905, square: 0.003, side: -0.12, front: -0.115 },
    // Halfway from the trochanter to the knee women measure 0.87 and men 0.92 of the greatest girth, women 1.0 and men 1.09 as deep as broad.
    { place: 0.53, girth: { thighCircumference: 0.68, lowerThighCircumference: 0.34 }, ratio: 1.13, square: 0.003, side: -0.006, front: -0.083 },
    // The usual girths are the means of women and men of `HUMAN_MEASURE_TABLE` against their stature.
    { place: 0.905, girth: { lowerThighCircumference: 1 }, usual: 0.2275, ratio: 1.117, square: 0.004, side: 0.013, front: 0.101 },
    { place: 1.015, girth: { kneeCircumference: 1 }, usual: 0.2222, ratio: 1.16, square: -0.004, side: 0.025, front: -0.128 },
    // The tape finds the calf where it is greatest, so on both sides of it the girth is less, and more so towards the knee, whose girth draws the line up.
    { place: 1.261, girth: { calfCircumference: 0.983 }, usual: 0.2122, ratio: 1.095, square: 0.009, side: -0.2, front: -0.31 },
    { place: 1.311, girth: { calfCircumference: 1 }, usual: 0.2159, ratio: 1.085, square: 0.011, side: -0.25, front: -0.339 },
    { place: 1.361, girth: { calfCircumference: 0.987 }, usual: 0.2131, ratio: 1.1, square: 0.013, side: -0.26, front: -0.35 },
    // The back still goes in to the heel here while the front does not turn to the foot yet, so the leg is least a little below.
    { place: 1.876, girth: { ankleCircumference: 1 }, least: 0.06, ratio: 1.419, square: 0.045, side: -0.1, front: -0.135 },
    // The joint has the height of the outer ankle bone, and the calliper is laid there.
    { place: 2, girth: { ankleCircumference: 1.1 }, ratio: 1.31, square: 0.051, side: 0, front: 0.12, calipers: ["bimalleolarBreadth"] },
    { place: 2.039, girth: { ankleCircumference: 1.154 }, ratio: 1.42, square: 0.042, side: 0, front: 0.088 },
    { place: 2.103, girth: { ankleCircumference: 1.12 }, ratio: 1.75, square: 0.014, side: 0, front: -0.25 },
    { place: 2.16, girth: { ankleCircumference: 1.08 }, ratio: 1.75, square: 0.014, side: 0, front: -0.25 },
  ],
  swellings: {
    adductors: { place: 0.297, direction: 348, tissue: "muscle", height: 0.168, above: 0.114, below: 0.481, width: 42.9 },
    rectusFemoris: { place: 0.314, direction: 65.8, tissue: "muscle", height: 0.4, above: 0.559, below: 0.369, width: 58.8 },
    // Its belly is thickest at half the femur, clear of the hip, whose breadth is a measure of its own.
    vastusLateralis: { place: 0.5, direction: 180, tissue: "muscle", height: 0.2, above: 0.17, below: 0.2, width: 58.4 },
    vastusMedialis: { place: 0.7, direction: 26.6, tissue: "muscle", height: 0.15, above: 0.28, below: 0.16, width: 34 },
    hamstrings: { place: 0.615, direction: 264.1, tissue: "muscle", height: 0.156, above: 0.157, below: 0.203, width: 67.2 },
    patella: { place: 1.016, direction: 90.5, tissue: "bone", bone: "kneeBreadth", height: 0.2, above: 0.138, below: 0.103, width: 35.6 },
    medialCondyle: { place: 0.977, direction: 349.4, tissue: "bone", bone: "kneeBreadth", height: 0.09, above: 0.12, below: 0.11, width: 24 },
    lateralCondyle: { place: 1.053, direction: 165.2, tissue: "bone", bone: "kneeBreadth", height: 0.13, above: 0.122, below: 0.136, width: 39.6 },
    tibialTuberosity: { place: 1.084, direction: 102, tissue: "bone", bone: "kneeBreadth", height: 0.072, above: 0.055, below: 0.107, width: 32 },
    bicepsTendon: { place: 0.975, direction: 202, tissue: "muscle", height: 0.198, above: 0.132, below: 0.096, width: 28.8 },
    gastrocnemiusMedial: { place: 1.28, direction: 328, tissue: "muscle", height: 0.352, above: 0.204, below: 0.28, width: 57.6 },
    gastrocnemiusLateral: { place: 1.213, direction: 245.5, tissue: "muscle", height: 0.202, above: 0.113, below: 0.172, width: 50.5 },
    soleus: { place: 1.41, direction: 250, tissue: "muscle", height: 0.201, above: 0.137, below: 0.142, width: 61.1 },
    peroneal: { place: 1.395, direction: 183.3, tissue: "muscle", height: 0.17, above: 0.487, below: 0.199, width: 41.3 },
    shin: { place: 1.33, direction: 54.1, tissue: "bone", bone: "kneeBreadth", height: 0.12, above: 0.298, below: 0.562, width: 38.4 },
    achilles: { place: 1.974, direction: 262.3, tissue: "muscle", height: 0.255, above: 0.11, below: 0.119, width: 18 },
    medialMalleolus: { place: 1.976, direction: 8, tissue: "bone", bone: "bimalleolarBreadth", height: 0.05, above: 0.06, below: 0.04, width: 35 },
    lateralMalleolus: { place: 2, direction: 190, tissue: "bone", bone: "bimalleolarBreadth", height: 0.05, above: 0.06, below: 0.04, width: 35 },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.68 },
    { place: 1, female: 0.7, male: 0.45 },
    { place: 1.4, female: 0.9, male: 0.5 },
    { place: 1.95, female: 0.4, male: 0.3 },
  ],
  // The root lies at the seat, wherever the person has it.
  reach: { from: -0.236, root: -0.071, to: 2.16, depth: 0.6, upright: true },
};
