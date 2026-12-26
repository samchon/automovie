import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Arm from the breastbone to the wrist round the clavicle, the humerus and the forearm.
 *
 * Each row is one named bone, muscle, pad of fat or fold, and its height a share
 * of the size of that tissue. ESTIMATE: the places start from anatomy and were
 * fitted, inside the range of each bone or muscle, to the skin of one woman. The
 * layer of fat follows ultrasound and MRI of adults: women of normal weight carry
 * 17.5 mm on the abdomen, 15.5 on the thigh and 14.5 behind the upper arm, men
 * 12.3 and 6.3 on the first two
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC11869708/).
 */
export const HUMAN_ARM_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.348, girth: { axillaryArmCircumference: 0.86 }, ratio: 1.962, square: -0.1, side: -0.325, front: -0.512 },
    { place: 0.548, girth: { axillaryArmCircumference: 1.201 }, ratio: 0.99, square: -0.048, side: 0.151, front: -0.435 },
    { place: 0.815, girth: { axillaryArmCircumference: 1.48 }, ratio: 0.78, square: 0.04, side: 0.26, front: -0.04 },
    { place: 1.004, girth: { axillaryArmCircumference: 1.32 }, ratio: 0.75, square: 0.06, side: 0.12, front: -0.01 },
    { place: 1.18, girth: { axillaryArmCircumference: 1 }, ratio: 0.828, square: -0.028, side: -0.372, front: 0.047 },
    { place: 1.36, girth: { axillaryArmCircumference: 0.508, upperArmCircumference: 0.482 }, ratio: 0.901, square: -0.012, side: -0.06, front: 0 },
    { place: 1.55, girth: { upperArmCircumference: 1 }, ratio: 0.858, square: -0.01, side: 0.105, front: -0.106 },
    { place: 1.998, girth: { elbowCircumference: 1 }, ratio: 0.744, square: 0.045, side: 0.15, front: -0.32 },
    { place: 2.248, girth: { forearmCircumference: 1 }, ratio: 0.851, square: -0.015, side: 0.097, front: -0.30, section: "forearm" },
    { place: 2.95, girth: { wristCircumference: 1 }, ratio: 1.224, square: 0.081, side: 0.024, front: -0.199, calipers: ["wristDepth", "wristSkinBreadth"] },
  ],
  swellings: {
    deltoidFront: { place: 0.973, direction: 63.8, tissue: "muscle", height: 0.27, above: 0.24, below: 0.24, width: 40 },
    deltoid: { place: 1.262, direction: 1.2, tissue: "muscle", height: 0.273, above: 0.1, below: 0.11, width: 54 },
    deltoidBack: { place: 1.141, direction: 326.9, tissue: "muscle", height: 0.303, above: 0.241, below: 0.4, width: 38.3 },
    pectoralTendon: { place: 0.976, direction: 95.5, tissue: "muscle", height: 0.15, above: 0.18, below: 0.2, width: 34 },
    teresMajor: { place: 0.9, direction: 274.3, tissue: "muscle", height: 0.365, above: 0.226, below: 0.256, width: 44.4 },
    armpitHollow: { place: 1.084, direction: 177.6, tissue: "fold", height: 0.813, above: 0.129, below: 0.142, width: 26.6 },
    triceps: { place: 1.57, direction: 284.3, tissue: "muscle", height: 0.311, above: 0.356, below: 0.459, width: 68 },
    biceps: { place: 1.72, direction: 93.3, tissue: "muscle", height: 0.45, above: 0.228, below: 0.172, width: 53.7 },
    brachialis: { place: 1.876, direction: 55, tissue: "muscle", height: 0.181, above: 0.234, below: 0.094, width: 31.7 },
    olecranon: { place: 2.019, direction: 278.7, tissue: "bone", bone: "elbowBreadth", height: 0.178, above: 0.16, below: 0.18, width: 34 },
    medialEpicondyle: { place: 1.974, direction: 185.5, tissue: "bone", bone: "elbowBreadth", height: 0.01, above: 0.066, below: 0.058, width: 24.2 },
    elbowHollow: { place: 2.005, direction: 94.7, tissue: "fold", height: 0.42, above: 0.16, below: 0.16, width: 43.8 },
    brachioradialis: { place: 2.314, direction: 0, tissue: "muscle", height: 0.12, above: 0.202, below: 0.198, width: 58.3 },
    extensors: { place: 2.222, direction: 0, tissue: "muscle", height: 0.14, above: 0.29, below: 0.6, width: 50.1 },
    flexors: { place: 2.198, direction: 180, tissue: "muscle", height: 0.16, above: 0.278, below: 0.434, width: 47.2 },
    ulnarCrest: { place: 2.18, direction: 270, tissue: "bone", bone: "elbowBreadth", height: 0.04, above: 0.16, below: 0.175, width: 26.4 },
    wristTendons: { place: 2.883, direction: 102.5, tissue: "muscle", height: 0.286, above: 0.228, below: 0.094, width: 33 },
    ulnarStyloid: { place: 2.936, direction: 231.3, tissue: "bone", bone: "wristBreadth", height: 0.042, above: 0.046, below: 0.039, width: 23.3 },
    radialStyloid: { place: 2.921, direction: 55.8, tissue: "bone", bone: "wristBreadth", height: 0.048, above: 0.058, below: 0.048, width: 33.4 },
  },
  layer: [
    { place: 1, female: 1.2, male: 0.7 },
    { place: 1.5, female: 1.4, male: 0.7 },
    { place: 2.2, female: 0.9, male: 0.5 },
    { place: 2.95, female: 0.4, male: 0.3 },
  ],
  reach: { from: 0.298, root: 0.497, to: 2.9, seat: 0.892, depth: 0.277 },
};
