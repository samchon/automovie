import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * The one section of the wrist, with its middle on the bone. Its two calipers face the side and the front of
 * a forearm whose palm looks at the body. Derived: 57 of breadth by 38 of depth at a girth of 151.2, the
 * proportion of `HUMAN_BODY_RELATIONS`.
 */
const WRIST: Omit<IHumanLimbForm.IStation, "place"> = {
  girth: { wristCircumference: 1 },
  ratio: 1.5,
  square: 0.044,
  side: 0,
  front: 0,
  calipers: ["wristDepth", "wristSkinBreadth"],
};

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
 *
 * The outer line over the deltoid follows the person's own points in `layHumanShoulder`. Of the
 * muscle, only its front and its back stand here as marks.
 */
export const HUMAN_ARM_FORM: IHumanLimbForm = {
  stations: [
    // ESTIMATE (all builds, sexes, ages): proximal buried root pulled forward and narrower inside the trunk so its cap stays deeply buried behind the scapula.
    { place: 0.348, girth: { axillaryArmCircumference: 0.72 }, ratio: 1.962, square: -0.1, side: -0.325, front: -0.22 },
    { place: 0.548, girth: { axillaryArmCircumference: 1.201 }, ratio: 0.99, square: -0.048, side: 0.151, front: -0.2 },
    // Before the joint the arm lies in the chest and stands out before it nowhere, or a groove would run down from the shoulder point.
    { place: 0.815, girth: { axillaryArmCircumference: 1.48 }, ratio: 0.66, square: 0.04, side: 0.26, front: -0.2 },
    // Behind the joint lie half the head of the humerus, the tendons on it, the deltoid and the fat. ESTIMATE: at least 21, 9, 12 and 6 mm on a
    // woman and 24, 9, 12 and 6 on a man; ratio 0.98 -> 1.24 -> 1.59 progresses evenly into the axillary depth across all builds, sexes and ages.
    { place: 1.004, girth: { axillaryArmCircumference: 1.32 }, ratio: 0.98, square: 0.06, side: 0.12, front: -0.22 },
    // Where the deltoid stands out farthest. ESTIMATE: between the joint and the armpit, smoothing proximal front (-0.22 -> -0.15 -> -0.06) while bridging into the axillary ratio.
    { place: 1.092, girth: { axillaryArmCircumference: 1.2 }, ratio: 1.24, square: 0.02, side: -0.11, front: -0.15 },
    // At the armpit the arm is far deeper than broad, for its folds run into the chest and the back. Source: 113.6 of depth at a girth of
    // 302.4 on 46 women (Young et al. 1983, FAA-AM-83-16) and 124.9 at 319.1 on 31 men (McConville et al. 1980, AFAMRL-TR-80-119).
    // Derived: these depths, 0.376 and 0.391 of the girth, with the moderated axillary folds and anterior deltoid.
    { place: 1.18, girth: { axillaryArmCircumference: 1 }, ratio: 1.59, sex: { female: 1, male: 1.235 }, square: -0.028, side: -0.32, front: -0.06 },
    // From the middle of the upper arm on the tapes lie square to the bone. A station between two tapes asks for none and gives way with both.
    // ESTIMATE: half way to the middle of the upper arm the section lies half way between both. Derived: the ratios are the geometric means of
    // both neighbours. A shallower section would draw a hollow in front of the arm and behind it.
    { place: 1.36, girth: { axillaryArmCircumference: 0.508, upperArmCircumference: 0.482 }, ratio: 1.29, sex: { female: 1, male: 1.235 }, square: -0.012, side: -0.06, front: 0.03 },
    // A relaxed upper arm is deeper than broad, more so in men. Source: 92.6 of depth at a girth of 278 on 46 women (Young et al. 1983,
    // FAA-AM-83-16) and 108.3 at 301 on 31 men (McConville et al. 1980, AFAMRL-TR-80-119). Derived: the ratios draw these
    // depths, 0.333 and 0.36 of the girth, on the average woman and man. Own: with the marks of both muscles the middle of the section lies
    // where the lines to the front, the back and both sides run on from the armpit to the elbow, each with one belly at most.
    // The survey tapes half way from the acromion to the olecranon, which is half way down the bone within what its points tell.
    { place: 1.5, girth: { upperArmCircumference: 1 }, across: true, ratio: 0.965, sex: { female: 1, male: 1.235 }, square: -0.01, side: 0.02, front: 0.03 },
    // layHumanShoulder places a separate tape 50 mm above the epicondyles on the fitted humerus.
    // At the joint `broadenHumanElbow` gives the breadth, and the olecranon tape the depth.
    // The middle of the section leaves the rounded line of the bones towards the olecranon and comes back over the first fifth of the forearm.
    // Own: a return within 3 cm turned the whole skin by 18 degrees from one row to the next, a ring round the arm. Now 5 cm share the bend.
    { place: 1.998, girth: { elbowCircumference: 1 }, ratio: 1.11, square: 0.045, side: 0.03, front: -0.14, calipers: ["elbowSkinBreadth"] },
    // The middles of the sections below the elbow lie on the straight line between both joints to within 1 mm to the sides. Source:
    // ellipses at 17 levels of six scanned forearms (PMC8079810). So the two sides are nearly mirror images, muscles included.
    // The forearm's tape is the greatest one below the elbow, so the fuller elbow of a slender arm has ended here.
    // ESTIMATE: 3 cm below the joint, past the olecranon and the head of the radius. The breadth is that between its neighbours, so both
    // sides rise evenly into the forearm. The ulna lies under the skin from the olecranon to the wrist, so the back runs straight there and
    // the muscles swell before it. Derived: with this share and depth the girth and the breadth are greatest at the tape, not above it, and
    // the section is as deep behind as its neighbours, so no band runs round the arm there.
    { place: 2.13, girth: { forearmCircumference: 0.99 }, ratio: 1.1, square: 0.013, side: 0.05, front: -0.05 },
    // The greatest girth of the forearm lies where both of its muscles are fullest, between the marks of the flexors and the extensors.
    // Derived: with them a third of the girth is breadth, seen with the palm to the thigh. The same scans have 0.345 with the palm turned back.
    { place: 2.21, girth: { forearmCircumference: 1 }, across: true, ratio: 1.105, square: -0.015, side: 0.05, front: 0, section: "forearm" },
    // layHumanShoulder takes this initial level to the actual tip of the radius.
    { place: 2.98, ...WRIST },
    // The arm goes on past the wrist with the same section, and the palm runs out of it (`leadHumanPalm`).
    { place: 3.12, ...WRIST },
  ],
  swellings: {
    // ESTIMATE (all builds, sexes, ages): broadened and moderated anterior deltoid (height 0.18, width 52 deg) bridges smoothly across the deltopectoral groove.
    deltoidFront: { place: 0.973, direction: 105, tissue: "muscle", height: 0.18, above: 0.24, below: 0.24, width: 52 },
    deltoidBack: { place: 1.141, direction: 213.1, tissue: "muscle", height: 0.303, above: 0.241, below: 0.4, width: 38.3 },
    // Both folds of the armpit, the front one of the great pectoral and the back one of teres major and latissimus.
    // ESTIMATE (all builds, sexes, ages): moderated and broadened (0.26, 38 deg, below 0.24) so the axillary folds blend smoothly without a sharp pinch crease.
    pectoralTendon: { place: 1.05, direction: 45, tissue: "muscle", height: 0.26, above: 0.3, below: 0.24, width: 38 },
    teresMajor: { place: 1.05, direction: 315, tissue: "muscle", height: 0.26, above: 0.3, below: 0.24, width: 38 },
    triceps: { place: 1.57, direction: 255.7, tissue: "muscle", height: 0.311, above: 0.356, below: 0.459, width: 68 },
    // Its belly fills the front of the arm from the armpit on, so it fades upwards over a third of the bone.
    biceps: { place: 1.72, direction: 86.7, tissue: "muscle", height: 0.38, above: 0.35, below: 0.172, width: 53.7 },
    brachialis: { place: 1.876, direction: 125, tissue: "muscle", height: 0.181, above: 0.234, below: 0.094, width: 31.7 },
    olecranon: { place: 2.019, direction: 261.3, tissue: "bone", bone: "elbowBreadth", height: 0.178, above: 0.16, below: 0.18, width: 34 },
    elbowHollow: { place: 2.005, direction: 85.3, tissue: "fold", height: 0.42, above: 0.16, below: 0.16, width: 43.8 },
    // It arises on the humerus, a tenth to a quarter of the bone above the elbow (17 arms, PMC6578484), so it stands beside the joint already.
    brachioradialis: { place: 2.16, direction: 180, tissue: "muscle", height: 0.12, above: 0.26, below: 0.35, width: 58.3 },
    extensors: { place: 2.222, direction: 180, tissue: "muscle", height: 0.14, above: 0.29, below: 0.6, width: 50.1 },
    flexors: { place: 2.198, direction: 0, tissue: "muscle", height: 0.16, above: 0.278, below: 0.434, width: 47.2 },
    ulnarCrest: { place: 2.18, direction: 270, tissue: "bone", bone: "elbowBreadth", height: 0.04, above: 0.16, below: 0.175, width: 26.4 },
    wristTendons: { place: 2.8, direction: 102.5, tissue: "muscle", height: 0.286, above: 0.228, below: 0.07, width: 33 },
    // Own: the ends of both bones stand out about 2 cm above the joint and are gone where the wrist is taped.
    ulnarStyloid: { place: 2.92, direction: 231.3, tissue: "bone", bone: "wristBreadth", height: 0.042, above: 0.046, below: 0.035, width: 23.3 },
    radialStyloid: { place: 2.92, direction: 55.8, tissue: "bone", bone: "wristBreadth", height: 0.048, above: 0.058, below: 0.035, width: 33.4 },
  },
  layer: [
    { place: 1, female: 1.2, male: 0.7 },
    { place: 1.5, female: 1.4, male: 0.7 },
    { place: 2.2, female: 0.9, male: 0.5 },
    { place: 2.95, female: 0.4, male: 0.3 },
  ],
  // ESTIMATE (all builds, sexes, ages): depth 0.42 keeps the proximal buried arm cap well inside the trunk's back wall.
  reach: { from: 0.298, root: 0.497, to: 3.15, seat: 0.892, depth: 0.42 },
};
