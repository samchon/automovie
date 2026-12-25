import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Trunk from the crotch to the neck round the pelvis, the lumbar and thoracic spine and the neck.
 *
 * Each row is one named bone, muscle, pad of fat or fold, and its height a share
 * of the size of that tissue. ESTIMATE: the places start from anatomy and were
 * fitted, inside the range of each bone or muscle, to the skin of one woman. The
 * layer of fat follows ultrasound and MRI of adults: women of normal weight carry
 * 17.5 mm on the abdomen, 15.5 on the thigh and 14.5 behind the upper arm, men
 * 12.3 and 6.3 on the first two
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC11869708/).
 */
export const HUMAN_TRUNK_FORM: IHumanLimbForm = {
  stations: [
    { place: -0.506, girth: { hipCircumference: 0.573 }, ratio: 0.37, square: 0.189, side: 0, front: -0.335 },
    { place: -0.351, girth: { hipCircumference: 0.855 }, ratio: 0.602, square: -0.026, side: 0, front: -0.222 },
    { place: -0.132, girth: { hipCircumference: 1.004 }, ratio: 0.737, square: 0.021, side: 0, front: -0.153, section: "hip" },
    { place: 0.189, girth: { hipCircumference: 0.98 }, ratio: 0.808, square: -0.003, side: 0, front: -0.128, section: "hip" },
    { place: 0.773, girth: { hipCircumference: 0.526, waistCircumference: 0.51 }, ratio: 0.683, square: -0.019, side: 0, front: 0.039, own: "highHipCircumference" },
    { place: 1.346, girth: { waistCircumference: 1 }, ratio: 0.823, square: 0.02, side: 0, front: 0.083, section: "waist" },
    { place: 1.804, girth: { underbustCircumference: 1 }, ratio: 0.768, square: 0.026, side: 0, front: 0.096 },
    { place: 2.018, girth: { underbustCircumference: 1.036 }, ratio: 0.781, square: 0.007, side: 0, front: 0.094, section: "chest" },
    { place: 2.445, girth: { underbustCircumference: 0.727, neckBaseCircumference: 0.814 }, ratio: 0.604, square: 0.045, side: 0, front: 0.049 },
    { place: 2.744, girth: { underbustCircumference: 0.375, neckBaseCircumference: 1.245 }, ratio: 0.565, square: -0.005, side: 0, front: 0.002 },
    { place: 3.005, girth: { neckBaseCircumference: 1.427 }, ratio: 0.48, square: -0.018, side: 0, front: -0.092 },
    { place: 3.188, girth: { neckBaseCircumference: 0.64, neckCircumference: 0.507 }, ratio: 0.459, square: 0.096, side: 0, front: -0.139 },
    { place: 3.433, girth: { neckCircumference: 1 }, ratio: 0.549, square: 0.151, side: 0, front: -0.029 },
    { place: 3.816, girth: { neckCircumference: 0.929 }, ratio: 0.851, square: 0.021, side: 0, front: 0.159 },
    { place: 4.187, girth: { neckCircumference: 0.901 }, ratio: 0.978, square: -0.066, side: 0, front: 0.145 },
  ],
  swellings: {
    mons: { place: 0.034, direction: 90, tissue: "fat", height: 0.257, above: 0.152, below: 0.236, width: 18.6 },
    inguinalCrease: { place: 0.007, direction: 61.4, tissue: "fold", height: 0.27, above: 0.201, below: 0.127, width: 11.6, paired: true },
    trochanter: { place: -0.061, direction: 23.9, tissue: "bone", bone: "bicristalBreadth", height: 0.2, above: 0.201, below: 0.676, width: 29, paired: true },
    buttock: { place: 0.196, direction: 323, tissue: "muscle", height: 0.167, above: 0.612, below: 0.999, width: 32.1, paired: true },
    glutealCleft: { place: 0.145, direction: 270, tissue: "fold", height: 0.862, above: 1.233, below: 0.277, width: 9.1 },
    glutealFold: { place: -0.312, direction: 273.4, tissue: "fold", height: 0.802, above: 0.317, below: 0.173, width: 22.2, paired: true },
    iliacCrest: { place: 1.07, direction: 31.7, tissue: "bone", bone: "bicristalBreadth", height: 0.078, above: 0.282, below: 0.4, width: 50.3, paired: true },
    belly: { place: 0.67, direction: 90, tissue: "fat", height: 1.199, above: 0.414, below: 0.7, width: 34.8 },
    navel: { place: 1.057, direction: 90, tissue: "fold", height: 0.724, above: 0.089, below: 0.1, width: 8.6 },
    rectus: { place: 1.42, direction: 68.4, tissue: "muscle", height: 0.096, above: 0.251, below: 0.999, width: 17, paired: true },
    costalArch: { place: 1.56, direction: 41.5, tissue: "bone", bone: "biacromialBreadth", height: 0.067, above: 0.495, below: 0.213, width: 48, paired: true },
    spinalFurrow: { place: 1.607, direction: 270, tissue: "fold", height: 0.999, above: 1.107, below: 1.999, width: 18.7 },
    latissimus: { place: 1.98, direction: 343, tissue: "muscle", height: 0.16, above: 0.374, below: 0.362, width: 18.5, paired: true },
    scapula: { place: 2.286, direction: 320.1, tissue: "bone", bone: "biacromialBreadth", height: 0.037, above: 0.6, below: 0.309, width: 17.7, paired: true },
    trapezius: { place: 2.853, direction: 313.7, tissue: "muscle", height: 0.152, above: 0.304, below: 0.196, width: 19, paired: true },
    acromion: { place: 2.746, direction: 346.8, tissue: "bone", bone: "biacromialBreadth", height: 0.132, above: 0.299, below: 0.4, width: 23.9, paired: true },
    pectoral: { place: 2.425, direction: 20, tissue: "muscle", height: 0.105, above: 0.153, below: 0.302, width: 41.6, paired: true },
    clavicle: { place: 2.876, direction: 41.3, tissue: "bone", bone: "biacromialBreadth", height: 0.026, above: 0.133, below: 0.068, width: 25.1, paired: true },
    clavicularHollow: { place: 2.999, direction: 14.3, tissue: "fold", height: 0.746, above: 0.103, below: 0.108, width: 12.2, paired: true },
    notch: { place: 2.919, direction: 90, tissue: "fold", height: 0.748, above: 0.152, below: 0.176, width: 10.6 },
    sternomastoid: { place: 3.23, direction: 58.2, tissue: "muscle", height: 0.364, above: 0.311, below: 0.362, width: 32, paired: true },
    larynx: { place: 3.363, direction: 90, tissue: "muscle", height: 0.341, above: 0.442, below: 0.459, width: 24.3 },
    trapeziusUpper: { place: 3.298, direction: 277, tissue: "muscle", height: 0.135, above: 0.407, below: 0.693, width: 20.9, paired: true },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.8 },
    { place: 1.35, female: 0.97, male: 0.87 },
    { place: 2, female: 0.8, male: 0.5 },
    { place: 3, female: 0.7, male: 0.5 },
  ],
  breast: { place: 2.068, half: 32.2, fold: 0.242, upper: 0.438 },
  reach: { from: -0.526, root: -0.526, seat: -0.197, tip: 3.488, to: 4.086, sides: true, depth: 0.153 },
};
