import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Depth of the neck against its breadth, women 103 and 106 mm and men 123 and 117.
 *
 * @reference Vasavada et al. (2008), "Head and neck anthropometry, vertebral geometry and neck strength in height-matched men and women", J Biomech 41:114-121.
 */
const NECK = { female: 103 / 106, male: 123 / 117 } as const;

/** The two upper bellies divide the distance from the umbilicus to the lower ribs. */
const NAVEL = 1.057;
const RIBS = 1.804;
const HALF = (RIBS - NAVEL) / 4;
const RECTUS = {
  direction: 68.4, tissue: "muscle", abdomen: true, height: 0.096,
  above: HALF, below: HALF, width: 24, paired: true,
} as const;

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
    // The greatest section of the hip, which both thighs share. Below it the trunk is only the floor between them.
    { place: 0.196, girth: { hipCircumference: 1 }, ratio: 0.8, square: 0, side: 0, front: -0.1, section: "hip", calipers: ["hipBreadth", "buttockDepth"] },
    { place: 0.773, girth: { hipCircumference: 0.45, waistCircumference: 0.55 }, ratio: 0.78, square: -0.019, side: 0, front: 0.039, own: "highHipCircumference" },
    { place: 1.346, girth: { waistCircumference: 1 }, ratio: 0.823, square: 0.02, side: 0, front: 0.083, section: "waist" },
    // No measure tells how far the lowest ribs stand ahead. The front runs over them from the belly to the chest in one round.
    { place: RIBS, girth: { underbustCircumference: 1 }, ratio: 0.79, square: 0.026, side: 0, front: 0.096, median: { front: null } },
    { place: 2.018, girth: { underbustCircumference: 1.036 }, ratio: 0.781, square: 0.007, side: 0, front: 0.094, section: "chest" },
    // From here on no measure tells how square a section is, so each is an ellipse. Values that differed would swell and fall
    // between the axes from station to station, where no point of the person holds the skin.
    { place: 2.445, girth: { underbustCircumference: 0.727, neckBaseCircumference: 0.814 }, ratio: 0.604, square: 0, side: 0, front: 0.049 },
    { place: 2.744, girth: { underbustCircumference: 0.375, neckBaseCircumference: 1.245 }, ratio: 0.565, square: 0, side: 0, front: 0.002, level: "suprasternale" },
    { place: 3.005, girth: { neckBaseCircumference: 1.38 }, ratio: 0.58, square: 0, side: 0, front: -0.06 },
    { place: 3.188, girth: { neckBaseCircumference: 0.60, neckCircumference: 0.52 }, ratio: 0.68, square: 0, side: 0, front: -0.02 },
    { place: 3.433, girth: { neckCircumference: 1 }, ratio: 0.76, square: 0, side: 0, front: 0.04, level: "sideNeck" },
    { place: 3.816, girth: { neckCircumference: 1 }, ratio: 0.85, square: 0, side: 0, front: 0.11, level: "cervicale" },
    { place: 4.187, girth: { neckCircumference: 1 }, ratio: 1, sex: NECK, square: 0, side: 0, front: 0.13 },
    // The neck keeps its section up into the head.
    { place: 4.7, girth: { neckCircumference: 1 }, ratio: 1, sex: NECK, square: 0, side: 0, front: 0.13 },
  ],
  swellings: {
    mons: { place: 0.034, direction: 90, tissue: "fat", height: 0.12, above: 0.18, below: 0.25, width: 22, sex: { female: 1, male: 0.65 } },
    // ESTIMATE: holds across adult and minor builds, both sexes; softened from 0.12/18 to avoid a pinched anterior-medial groin hollow.
    inguinalCrease: { place: 0.007, direction: 61.4, tissue: "fold", height: 0.06, above: 0.22, below: 0.24, width: 24, paired: true },
    // ESTIMATE: holds across adult and minor builds, both sexes; below shortened from 0.999 to 0.65 so gluteal fullness stays localized below the lumbar hollow.
    buttock: { place: 0.196, direction: 306, tissue: "muscle", height: 0.20, above: 0.612, below: 0.65, width: 36, paired: true, sex: { female: 1, male: 0.95 } },
    glutealCleft: { place: 0.145, direction: 270, tissue: "fold", height: 0.86, above: 1.233, below: 0.277, width: 10 },
    belly: { place: 0.67, direction: 90, tissue: "fat", abdomen: true, height: 0.30, above: 0.45, below: 0.7, width: 45 },
    // ESTIMATE: the fat over either iliac crest spreads towards the waist and the seat. Its broad side carries less relief than the lower belly.
    flank: { place: 0.773, direction: 0, paired: true, tissue: "fat", abdomen: true, height: 0.15, above: 0.577, below: 0.573, width: 45 },
    navel: { place: NAVEL, direction: 90, tissue: "fold", abdomen: true, height: 0.724, above: 0.089, below: 0.1, width: 8.6 },
    // The paired muscles are thicker between tendinous intersections (https://pubmed.ncbi.nlm.nih.gov/28671887/).
    // ESTIMATE: the intersections lie at the navel, midway up to the lower ribs and at the ribs.
    // Each upper belly falls to 1/e at either intersection. The part below the navel runs on to the pubis.
    rectusLower: { ...RECTUS, place: 0.67, above: 0.45, below: NAVEL - 0.67 },
    rectus: { ...RECTUS, place: NAVEL + HALF },
    rectusUpper: { ...RECTUS, place: RIBS - HALF },
    // The margin of the ribs ends over the hollow of the belly, and upwards the ribs run on to the chest. The angle between both margins stays free.
    costalArch: { place: 1.56, direction: 41.5, tissue: "bone", bone: "biacromialBreadth", height: 0.03, above: 0.213, below: 0.495, width: 25, paired: true },
    // The furrow ends below the seventh cervical vertebra, whose spine stands out under the skin. ESTIMATE: 4 to 7 mm deep
    // between the blades and 6 to 9 at the last ribs of an average woman, 1 to 3 more on a man.
    spinalFurrow: { place: 1.607, direction: 270, tissue: "fold", height: 0.65, above: 1.107, below: 1, width: 18.7 },
    latissimus: { place: 1.98, direction: 343, tissue: "muscle", height: 0.16, above: 0.374, below: 0.362, width: 18.5, paired: true },
    // ESTIMATE: holds across adult and minor builds, both sexes; moderated from 0.038/14 to 0.026/20 so the blade forms a broad anatomical contour rather than an upper-back hump (PMC8557038, PMC6078251).
    scapula: { place: 2.25, direction: 308, tissue: "bone", bone: "biacromialBreadth", height: 0.026, above: 0.3, below: 0.35, width: 20, paired: true },
    // ESTIMATE: the muscle is thickest between the spine and the blade. On the edge of the shoulder it would bend the back in one corner.
    trapezius: { place: 2.703, direction: 302, tissue: "muscle", height: 0.08, above: 0.4, below: 0.35, width: 22, paired: true },
    // `layHumanNeckBase` lays the sides over the acromion and the edge of the trapezius from the person's own points.
    pectoral: { place: 2.425, direction: 20, tissue: "muscle", height: 0.105, above: 0.24, below: 0.36, width: 41.6, paired: true },
    // The muscle is 11.9 mm thick in untrained young men (https://intjexersci.com/files/ijes/vol13/iss6/12.pdf).
    // ESTIMATE: holds across adult and minor builds, scaled by sex; crisper inferior border (above 0.18) and smooth upper fade (below 0.5) to the clavicle.
    pectoralMajor: { place: 2.02, direction: 58, tissue: "muscle", height: 0.115, above: 0.18, below: 0.5, width: 36, paired: true, sex: { female: 0.05, male: 1 } },
    // ESTIMATE: as broad as the breastbone between both muscles, whose own bells already leave most of the hollow over it.
    sternalFurrow: { place: 2.04, direction: 90, tissue: "fold", height: 0.16, above: 0.28, below: 0.5, width: 20, sex: { female: 0.05, male: 1 } },
    clavicle: { place: 2.876, direction: 41.3, tissue: "bone", bone: "biacromialBreadth", height: 0.026, above: 0.133, below: 0.068, width: 25.1, paired: true },
    clavicularHollow: { place: 2.999, direction: 30, tissue: "fold", height: 0.20, above: 0.18, below: 0.18, width: 24, paired: true },
    // Suprasternale is the lowest place of the jugular notch.
    notch: { place: 2.744, level: "suprasternale", direction: 90, tissue: "fold", height: 0.24, above: 0.14, below: 0.12, width: 10.6 },
    sternomastoid: { place: 3.23, direction: 58.2, tissue: "muscle", height: 0.14, above: 0.311, below: 0.362, width: 32, paired: true },
    larynx: { place: 3.55, direction: 90, tissue: "muscle", height: 0.08, above: 0.22, below: 0.22, width: 16, sex: { female: 0.05, male: 1 } },
    trapeziusUpper: { place: 3.298, direction: 277, tissue: "muscle", height: 0.08, above: 0.407, below: 0.693, width: 20.9, paired: true },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.8 },
    { place: 1.35, female: 0.97, male: 0.87 },
    { place: 2, female: 0.8, male: 0.5 },
    { place: 3, female: 0.7, male: 0.5 },
  ],
  // The chest stays with the ribs.
  hip: { crotch: -0.526, seat: 0.196, highHip: 0.773, waist: 1.346, end: 2.018 },
  breast: { place: 2.068, half: 34.5, fold: 0.242, upper: 0.48 },
  // The floor closes from the seat to the crotch with superelliptic power 3.5 (ESTIMATE, all builds/sexes/ages) so the pubic/perineal arch stays flush with the lower abdomen and medial thighs while preserving seat and inseam exact.
  // The sections are level up to the bust point, as the tapes and calipers are. The neck stands across its bones from its base on.
  reach: {
    from: -0.515, root: 0.196, tip: 3.488, to: 4.086, sides: true, even: true, depth: 0.38, round: [{ from: 0.196, to: -0.526, power: 3.5 }],
    level: { until: 2.068, turned: 2.744 },
  },
};
