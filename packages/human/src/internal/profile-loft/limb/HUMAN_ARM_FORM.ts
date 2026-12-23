import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Arm from the breastbone to the wrist round the clavicle, the humerus and the forearm.
 *
 * ESTIMATE: the places are those of the named muscles and bones. The shares
 * were fitted to the skin of one woman and stand for every adult until more
 * bodies are fitted.
 */
export const HUMAN_ARM_FORM: IHumanLimbForm = {
  stations: [
    { place: 0.35, girth: { axillaryArmCircumference: 0.8716 }, ratio: 2.1989, square: -0.0511, side: -0.3319, front: -0.3759 },
    { place: 0.55, girth: { axillaryArmCircumference: 1.1762 }, ratio: 0.9408, square: 0.1905, side: 0.2867, front: -0.4224 },
    { place: 0.8, girth: { axillaryArmCircumference: 1.853 }, ratio: 0.7042, square: 0.0673, side: 0.3882, front: 0.0041 },
    { place: 1, girth: { axillaryArmCircumference: 1.5321 }, ratio: 0.5657, square: 0.1858, side: 0.0135, front: 0.0184 },
    { place: 1.18, girth: { axillaryArmCircumference: 1 }, ratio: 0.82, square: 0.0771, side: -0.6986, front: -0.0196 },
    { place: 1.36, girth: { axillaryArmCircumference: 0.5125, upperArmCircumference: 0.4856 }, ratio: 0.9544, square: 0.0118, side: -0.1471, front: -0.0534 },
    { place: 1.55, girth: { upperArmCircumference: 1 }, ratio: 1.0326, square: -0.0204, side: 0.0177, front: -0.144 },
    { place: 2, girth: { elbowCircumference: 1 }, ratio: 1.1212, square: 0.0141, side: 0.0805, front: -0.2172 },
    { place: 2.25, girth: { forearmCircumference: 1 }, ratio: 0.9969, square: -0.0211, side: 0.136, front: -0.3545 },
    { place: 2.95, girth: { wristCircumference: 1 }, ratio: 1.0668, square: 0.0622, side: 0.0504, front: -0.2591 },
  ],
  swellings: {
    acromion: { place: 0.87, direction: 350, height: 0.2213, above: 0.2, below: 0.181, width: 41.6 },
    deltoidFront: { place: 1, direction: 69.6, height: 0.3073, above: 0.3, below: 0.186, width: 29.6 },
    deltoid: { place: 1.226, direction: 5.3, height: 0.413, above: 0.1, below: 0.123, width: 60.2 },
    deltoidBack: { place: 1, direction: 321.9, height: 0.3075, above: 0.3, below: 0.1, width: 18 },
    pectoralFold: { place: 1.098, direction: 122.1, height: 0.0688, above: 0.134, below: 0.06, width: 29.1 },
    armpitHollow: { place: 1.143, direction: 210, height: -0.0412, above: 0.05, below: 0.096, width: 33.7 },
    latissimusFold: { place: 1.04, direction: 260, height: 0.1186, above: 0.2, below: 0.143, width: 36.3 },
    triceps: { place: 1.42, direction: 332, height: 0.3166, above: 0.6, below: 0.6, width: 44.6 },
    biceps: { place: 1.614, direction: 65.1, height: 0.1602, above: 0.169, below: 0.165, width: 57.5 },
    brachialis: { place: 1.83, direction: 48.7, height: 0.1348, above: 0.19, below: 0.152, width: 35.8 },
    olecranon: { place: 2.001, direction: 292.7, height: 0.2502, above: 0.2, below: 0.075, width: 34.6 },
    medialEpicondyle: { place: 2.008, direction: 184.9, height: 0.0305, above: 0.133, below: 0.173, width: 23 },
    lateralEpicondyle: { place: 1.962, direction: 5.8, height: 0.0625, above: 0.11, below: 0.104, width: 27.9 },
    cubitalGroove: { place: 2.037, direction: 250, height: -0.1452, above: 0.082, below: 0.074, width: 22.3 },
    olecranonHollow: { place: 2.018, direction: 308.1, height: -0.0637, above: 0.058, below: 0.046, width: 12.6 },
    bicepsTendon: { place: 2.08, direction: 90, height: 0.2786, above: 0.12, below: 0.18, width: 36.9 },
    elbowHollow: { place: 2.06, direction: 89.8, height: -0.8525, above: 0.18, below: 0.203, width: 54.4 },
    brachioradialis: { place: 2.186, direction: 56.4, height: 0.1655, above: 0.12, below: 0.25, width: 51.1 },
    extensors: { place: 2.133, direction: 330.9, height: 0.192, above: 0.117, below: 0.365, width: 43.5 },
    flexors: { place: 2.16, direction: 130.1, height: 0.4277, above: 0.158, below: 0.505, width: 51.7 },
    flexorUlnaris: { place: 2.268, direction: 225, height: 0.0623, above: 0.096, below: 0.296, width: 37.8 },
    ulnarCrest: { place: 2.07, direction: 260, height: 0.2092, above: 0.089, below: 0.126, width: 28.6 },
    extensorBorder: { place: 2.735, direction: 300.2, height: 0.1174, above: 0.471, below: 0.207, width: 38.9 },
    wristTendons: { place: 2.895, direction: 105.7, height: 0.3802, above: 0.265, below: 0.092, width: 37.8 },
    ulnarStyloid: { place: 2.94, direction: 234.1, height: 0.1042, above: 0.084, below: 0.07, width: 24.3 },
    radialStyloid: { place: 2.961, direction: 60, height: 0.1851, above: 0.088, below: 0.07, width: 42.9 },
    deltopectoralGroove: { place: 0.959, direction: 85, height: -0.0593, above: 0.108, below: 0.115, width: 18 },
    pectoralTendon: { place: 0.998, direction: 100, height: 0.1765, above: 0.1, below: 0.244, width: 30.6 },
    teresMajor: { place: 0.92, direction: 287.9, height: 0.2321, above: 0.4, below: 0.363, width: 44.8 },
  },
  reach: {
    from: 0.3, root: 0.5, to: 2.9, depth: 0.277, near: 0.104,
    band: { from: 0.5, to: 0.88, past: 0.2, late: 0.3 },
  },
};
