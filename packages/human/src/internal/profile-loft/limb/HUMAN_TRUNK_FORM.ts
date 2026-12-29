import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Depth of the neck against its breadth, women 103 and 106 mm and men 123 and 117.
 *
 * @reference Vasavada et al. (2008), "Head and neck anthropometry, vertebral geometry and neck strength in height-matched men and women", J Biomech 41:114-121.
 */
const NECK = { female: 103 / 106, male: 123 / 117 } as const;

/** The two upper bellies divide the distance from the umbilicus to the lower ribs. */
const NAVEL = 1.057;
/** Both calipers and the tape over the bust belong to the same rib section, even when the upright tape moves it. */
const CHEST = 2.018;
/** Distance from the point down to the fold in bones. */
const FOLD = 0.242;
const RIBS = CHEST - FOLD;
const HALF = (RIBS - NAVEL) / 4;
const RECTUS = {
  direction: 68.4, tissue: "muscle", abdomen: true, height: 0.075,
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
    { place: 0.196, girth: { hipCircumference: 1 }, ratio: 0.8, square: 0, side: 0, front: 0.01, section: "hip", calipers: ["hipBreadth", "buttockDepth"] },
    // No measure tells how far it stands back either. The back runs over it from the seat to the waist in one line, so no second crest rises over the buttocks.
    { place: 0.773, girth: { hipCircumference: 0.45, waistCircumference: 0.55 }, ratio: 0.78, square: -0.019, side: 0, front: -0.02, own: "highHipCircumference", median: { behind: null } },
    { place: 1.346, girth: { waistCircumference: 1 }, ratio: 0.823, square: 0.02, side: 0, front: 0.083, section: "waist" },
    // No measure tells how far the lowest ribs stand ahead. The front runs over them from the belly to the chest in one round.
    { place: RIBS, girth: { underbustCircumference: 1 }, ratio: 0.79, square: 0.026, side: 0, front: 0.096, median: { front: null } },
    { place: CHEST, girth: { underbustCircumference: 1.036 }, ratio: 0.781, square: 0.007, side: 0, front: 0.094, section: "chest" },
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
    // ESTIMATE for adults and minors of both sexes: the fat lies before the pubic bones, below the seat. Higher, it stood before the thighs as a
    // block, whose end showed in the outline of the side as a notch.
    mons: { place: -0.08, direction: 90, tissue: "fat", height: 0.1, above: 0.35, below: 0.25, width: 22, sex: { female: 1, male: 0.65 } },
    // The crease follows the inguinal ligament from the pubis upwards and outwards to the front of the hip bone. ESTIMATE for adults and minors
    // of both sexes: two shallow marks on that line, the outer one shallower, for standing straightens the fold. Deeper than 0.12 it cut a sharp
    // groove into the upper thigh of a heavy person.
    inguinalCrease: { place: 0.05, direction: 64, tissue: "fold", height: 0.10, above: 0.22, below: 0.24, width: 20, paired: true },
    inguinalCreaseOuter: { place: 0.32, direction: 50, tissue: "fold", height: 0.08, above: 0.22, below: 0.24, width: 20, paired: true },
    // Each gluteus maximus is a mass of its own that rounds into the cleft. ESTIMATE for adults and minors of both sexes. At 0.20 height and
    // 36 degrees wide both ran together into one flat back; narrower than 30 degrees it pinched the upper thigh under the fold.
    buttock: { place: 0.196, direction: 299, tissue: "muscle", height: 0.25, above: 0.612, below: 0.65, width: 31, paired: true, sex: { female: 1, male: 0.95 } },
    // The cleft between both masses is narrow and as deep as the fat over them and the gap between the muscles together. ESTIMATE for adults and
    // minors of both sexes: it runs out on the sacrum, some 80 mm over the seat, and goes down to the perineum. With 0.277 upwards it was a
    // dimple, and with the fat alone a shallow groove.
    glutealCleft: { place: 0.145, direction: 270, tissue: "fold", height: 0.86, above: 1.233, below: 0.45, width: 11 },
    glutealGap: { place: 0.145, direction: 270, tissue: "muscle", height: -0.15, above: 1.233, below: 0.45, width: 11 },
    // Hips are broadest under the seat, 1.027 (women) and 1.013 (men) of the breadth there (AIST/HQL 2003).
    // The greater trochanter stays with the femur.
    // The outer gluteal mass follows the seat towards the thigh, even when the seat falls below the bone.
    // ESTIMATE across builds and ages. Of about 17 mm of relief on a 380 mm shoulder breadth and a
    // 125 mm lean radius, the bone carries 4.6 mm and the muscle 12.8 mm. Scaling the whole by fat
    // made the edge stand out several times as far on a heavy person.
    trochanter: { place: -0.15, direction: 0, tissue: "bone", bone: "biacromialBreadth", height: 0.012, above: 0.45, below: 0.45, width: 36, paired: true, sex: { female: 1, male: 0.9 } },
    glutealSide: { place: -0.15, direction: 0, tissue: "muscle", height: 0.102, above: 0.45, below: 0.45, width: 36, paired: true, sex: { female: 1, male: 0.9 } },
    // ESTIMATE: moderated abdominal pad (height 0.16, upward reach 0.45) across all builds, sexes and ages so normal waist-to-hip profiles do not bulge into a pot-belly.
    belly: { place: 0.67, direction: 90, tissue: "fat", abdomen: true, height: 0.16, above: 0.45, below: 0.45, width: 45 },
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
    // ESTIMATE: moderated costal arch (place 1.62, height 0.018) across all builds, sexes and ages to avoid a sharp epigastric ridge.
    costalArch: { place: 1.62, direction: 41.5, tissue: "bone", bone: "biacromialBreadth", height: 0.018, above: 0.213, below: 0.495, width: 25, paired: true },
    // The furrow ends below the seventh cervical vertebra, whose spine stands out under the skin. ESTIMATE: 4 to 7 mm deep
    // between the blades and 6 to 9 at the last ribs of an average woman, 1 to 3 more on a man; upward taper 0.75 keeps thoracic chest front aligned.
    spinalFurrow: { place: 1.607, direction: 270, tissue: "fold", height: 0.65, above: 1.107, below: 0.75, width: 18.7 },
    // It lies beside the ribs, outside the calliper of the chest. Source: 13.0 mm (2.3) thick at rest in healthy adults
    // (https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6572951/), read low on the back. ESTIMATE: the same thickness at the chest, 0.083 of the
    // average man's mean radius under the fat, and the same share on women and minors, for whom no reading was found. Its place 2.18 and
    // its reach of 0.48 downwards are estimates too, for the flank widens from the waist to the armpit.
    latissimus: { place: 2.18, direction: 343, tissue: "muscle", besideRibs: true, height: 0.083, above: 0.48, below: 0.362, width: 18.5, paired: true },
    // ESTIMATE: holds across adult and minor builds, both sexes; raised to 2.35 (lower taper 0.24) so the blade contour stays over the upper thorax without dragging the chest front backward (PMC8557038, PMC6078251).
    scapula: { place: 2.35, direction: 308, tissue: "bone", bone: "biacromialBreadth", height: 0.026, above: 0.24, below: 0.35, width: 20, paired: true },
    // ESTIMATE: the muscle is thickest between the spine and the blade. On the edge of the shoulder it would bend the back in one corner.
    trapezius: { place: 2.703, direction: 302, tissue: "muscle", height: 0.08, above: 0.4, below: 0.35, width: 22, paired: true },
    // `layHumanNeckBase` lays the sides over the acromion and the edge of the trapezius from the person's own points.
    pectoral: { place: 2.425, direction: 20, tissue: "muscle", height: 0.105, above: 0.24, below: 0.36, width: 41.6, paired: true },
    // The muscle is 11.9 mm thick in untrained young men (https://intjexersci.com/files/ijes/vol13/iss6/12.pdf).
    // ESTIMATE for both sexes and all ages. At 32 degrees from the breastbone two 36 degree bells still gave it
    // 91% of one peak. At 28 degrees they share 54% there and retain the full lateral support under each breast.
    pectoralMajor: { place: 2.08, direction: 58, tissue: "muscle", height: 0.095, above: 0.26, below: 0.5, width: 28, paired: true, sex: { female: 0.05, male: 1 } },
    // ESTIMATE: as broad as the breastbone between both muscles, whose own bells already leave most of the hollow over it. The skin is
    // tethered to the bone there and keeps some two thirds of the layer beside it: 2 mm deep on the average man, more on a stout one.
    sternalFurrow: { place: 2.04, direction: 90, tissue: "fold", height: 0.3, above: 0.28, below: 0.5, width: 20, sex: { female: 0.05, male: 1 } },
    // ESTIMATE (all builds, sexes, ages): half-widths 0.15/0.15 bones (~15 mm) satisfy Decision 3's sqrt(2*|H|*10) >= 14.4 mm crest radius on both sides of the collarbone.
    clavicle: { place: 2.876, direction: 41.3, tissue: "bone", bone: "biacromialBreadth", height: 0.026, above: 0.15, below: 0.15, width: 25.1, paired: true },
    clavicularHollow: { place: 2.999, direction: 30, tissue: "fold", height: 0.20, above: 0.18, below: 0.18, width: 24, paired: true },
    // Suprasternale is the lowest place of the jugular notch.
    notch: { place: 2.744, level: "suprasternale", direction: 90, tissue: "fold", height: 0.24, above: 0.14, below: 0.12, width: 10.6 },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.8 },
    { place: 1.35, female: 0.97, male: 0.87 },
    { place: 2, female: 0.8, male: 0.5 },
    { place: 3, female: 0.7, male: 0.5 },
  ],
  // The chest stays with the ribs.
  hip: { crotch: -0.526, seat: 0.196, highHip: 0.773, waist: 1.346, end: CHEST },
  // ESTIMATE: one third of the front quadrant outwards from the bust point. A broader base reaches the side caliper
  // on a shallow chest and makes the fit trade the projection of the bust for squarer ribs.
  // The lower pole ends on the rib tape. A longer fold adds projection to the given girth of the bare ribs.
  breast: { place: CHEST, half: 30, fold: FOLD, upper: 0.48 },
  // Behind, the floor closes in half an ellipse (power 2) so the cleft arches under without a level step behind the thighs.
  // In front, the pubis hangs fuller (front 2.7) before turning under, avoiding a recessed dark hollow or side-view notch above the crotch.
  // ESTIMATE for adults and minors of both sexes.
  // The sections are level up to the bust point, as the tapes and calipers are. The neck stands across its bones from its base on.
  reach: {
    from: -0.515, root: 0.196, tip: 3.488, to: 4.086, sides: true, even: true, depth: 0.38, round: [{ from: 0.196, to: -0.526, power: 2, front: 2.8 }],
    level: { until: 2.068, turned: 2.744 },
  },
};
