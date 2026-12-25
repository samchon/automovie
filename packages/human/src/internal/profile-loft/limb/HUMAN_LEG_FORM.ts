import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Leg from the hip into the foot round the femur and the shank.
 *
 * Each row is one named bone, muscle, pad of fat or fold, and its height a share
 * of the size of that tissue. ESTIMATE: the places start from anatomy and were
 * fitted, inside the range of each bone or muscle, to the skin of one woman. The
 * layer of fat follows ultrasound and MRI of adults: women of normal weight carry
 * 17.5 mm on the abdomen, 15.5 on the thigh and 14.5 behind the upper arm, men
 * 12.3 and 6.3 on the first two
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC11869708/).
 */
export const HUMAN_LEG_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.117, girth: { hipCircumference: 0.712 }, ratio: 0.978, square: 0.033, side: 0.205, front: -0.069, section: "hip" },
    { place: 0.006, girth: { hipCircumference: 0.683 }, ratio: 0.991, square: 0.074, side: 0.031, front: -0.163, section: "hip" },
    { place: 0.107, girth: { hipCircumference: 0.675 }, ratio: 1.153, square: 0.006, side: -0.129, front: -0.125, section: "hip" },
    { place: 0.252, girth: { thighCircumference: 1 }, ratio: 1.235, square: 0.003, side: -0.192, front: -0.034 },
    { place: 0.905, girth: { lowerThighCircumference: 1 }, ratio: 1.117, square: 0.004, side: 0.013, front: 0.101 },
    { place: 1.029, girth: { kneeCircumference: 1 }, ratio: 1.16, square: -0.004, side: -0.105, front: -0.128 },
    { place: 1.311, girth: { calfCircumference: 1 }, ratio: 1.085, square: 0.011, side: -0.164, front: -0.339 },
    { place: 1.876, girth: { ankleCircumference: 1 }, ratio: 1.419, square: 0.045, side: -0.058, front: -0.135 },
    { place: 1.962, girth: { ankleCircumference: 1.049 }, ratio: 1.762, square: 0.085, side: 0.034, front: 0.152 },
    { place: 2.039, girth: { ankleCircumference: 1.154 }, ratio: 1.693, square: 0.042, side: 0.032, front: 0.088 },
    { place: 2.103, girth: { ankleCircumference: 1.12 }, ratio: 1.75, square: 0.014, side: 0.032, front: -0.25 },
    { place: 2.16, girth: { ankleCircumference: 1.08 }, ratio: 1.75, square: 0.014, side: 0.032, front: -0.25 },
  ],
  swellings: {
    gluteus: { place: 0.142, direction: 315.6, tissue: "muscle", height: 0.417, above: 0.231, below: 0.087, width: 52.1 },
    glutealFold: { place: 0.133, direction: 277.8, tissue: "fold", height: 0.047, above: 0.079, below: 0.046, width: 29.8 },
    groin: { place: -0.158, direction: 111.4, tissue: "fold", height: 0.784, above: 0.213, below: 0.107, width: 23.1 },
    tensorFasciae: { place: 0.223, direction: 39.7, tissue: "muscle", height: 0.234, above: 0.194, below: 0.125, width: 37.8 },
    adductors: { place: 0.297, direction: 192, tissue: "muscle", height: 0.168, above: 0.114, below: 0.481, width: 42.9 },
    rectusFemoris: { place: 0.314, direction: 114.2, tissue: "muscle", height: 0.4, above: 0.559, below: 0.369, width: 58.8 },
    vastusLateralis: { place: 0.38, direction: 0, tissue: "muscle", height: 0.35, above: 0.15, below: 0.197, width: 58.4 },
    vastusMedialis: { place: 0.7, direction: 153.4, tissue: "muscle", height: 0.067, above: 0.261, below: 0.105, width: 27 },
    hamstrings: { place: 0.615, direction: 275.9, tissue: "muscle", height: 0.156, above: 0.157, below: 0.203, width: 67.2 },
    patella: { place: 1.016, direction: 89.5, tissue: "bone", bone: "kneeBreadth", height: 0.2, above: 0.138, below: 0.103, width: 35.6 },
    medialCondyle: { place: 0.977, direction: 190.6, tissue: "bone", bone: "kneeBreadth", height: 0.041, above: 0.102, below: 0.086, width: 18.1 },
    lateralCondyle: { place: 1.053, direction: 14.8, tissue: "bone", bone: "kneeBreadth", height: 0.18, above: 0.122, below: 0.136, width: 39.6 },
    tibialTuberosity: { place: 1.084, direction: 78, tissue: "bone", bone: "kneeBreadth", height: 0.072, above: 0.055, below: 0.107, width: 32 },
    bicepsTendon: { place: 0.975, direction: 338, tissue: "muscle", height: 0.198, above: 0.132, below: 0.096, width: 28.8 },
    gastrocnemiusMedial: { place: 1.28, direction: 212, tissue: "muscle", height: 0.352, above: 0.204, below: 0.28, width: 57.6 },
    gastrocnemiusLateral: { place: 1.213, direction: 294.5, tissue: "muscle", height: 0.202, above: 0.113, below: 0.172, width: 50.5 },
    soleus: { place: 1.41, direction: 290, tissue: "muscle", height: 0.201, above: 0.137, below: 0.142, width: 61.1 },
    peroneal: { place: 1.395, direction: 356.7, tissue: "muscle", height: 0.17, above: 0.487, below: 0.199, width: 41.3 },
    shin: { place: 1.33, direction: 125.9, tissue: "bone", bone: "kneeBreadth", height: 0.12, above: 0.298, below: 0.562, width: 38.4 },
    achilles: { place: 1.974, direction: 277.7, tissue: "muscle", height: 0.255, above: 0.11, below: 0.119, width: 18 },
    medialMalleolus: { place: 1.965, direction: 185, tissue: "bone", bone: "bimalleolarBreadth", height: 0.152, above: 0.072, below: 0.041, width: 39.3 },
    lateralMalleolus: { place: 1.976, direction: 8, tissue: "bone", bone: "bimalleolarBreadth", height: 0.081, above: 0.043, below: 0.035, width: 30.7 },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.68 },
    { place: 1, female: 0.7, male: 0.45 },
    { place: 1.4, female: 0.9, male: 0.5 },
    { place: 1.95, female: 0.4, male: 0.3 },
  ],
  reach: { from: -0.236, root: -0.15, to: 2.16, seat: 0.029, depth: 0.221 },
};
