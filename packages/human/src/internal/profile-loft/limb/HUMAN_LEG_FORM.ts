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
 *
 * @reference [Quadriceps and extensor apparatus](https://pmc.ncbi.nlm.nih.gov/articles/PMC2772911/)
 *   The tendon continues over the patella into the patellar ligament.
 * @reference [Popliteal region](https://www.ncbi.nlm.nih.gov/sites/books/NBK532891/)
 *   The hamstrings and the two heads of the gastrocnemius border the hollow.
 * @reference [Garza-Borjón et al.](https://www.mdpi.com/1648-9144/60/11/1860)
 *   Thigh circumferences at the upper patellar border and 50 and 100 mm above it.
 */
export const HUMAN_LEG_FORM: IHumanLimbForm = {
  stations: [
    // The ratio is that of a thigh as deep as broad over its muscles. `shapeHumanFold` takes the section to the person's own.
    { place: 0.252, girth: { thighCircumference: 1 }, ratio: 0.905, square: 0.003, side: -0.12, front: -0.115 },
    // Halfway from the trochanter to the knee women measure 0.87 and men 0.92 of the greatest girth, women 1.0 and men 1.09 as deep as broad.
    { place: 0.53, girth: { thighCircumference: 0.68, lowerThighCircumference: 0.34 }, ratio: 1.13, sex: { female: 0.94, male: 1.025 }, square: 0.003, side: -0.006, front: -0.083 },
    // The usual girths are the means of women and men of `HUMAN_MEASURE_TABLE` against their stature.
    // 100 mm over the kneecap the thigh has 85 mm more of girth than there, and 32 at 50 (Medicina 2024, 60:1860). The bellies of the muscles
    // end on this way, so without these two girths the thigh was hollow. ESTIMATE: the front runs down straight but for 2 mm.
    // ESTIMATE for all builds and ages. The centre moves back from 1.2% to 2.5% of the radius as the hamstrings taper.
    // Reversing that slope makes the rear outline turn out before the hollow.
    { place: 0.713, girth: { thighCircumference: 0.42, lowerThighCircumference: 0.58 }, usual: 0.278, ratio: 1.1, square: 0.02, side: -0.014, front: -0.012 },
    // ESTIMATE for both sexes and all ages. The outer belly shifts the centre 3.7% of a radius towards the outside.
    // At 5% here and 12% below the knee the two bellies left a hollow over the outer condyle.
    { place: 0.835, girth: { thighCircumference: 0.162, lowerThighCircumference: 0.845 }, usual: 0.2488, ratio: 1.08, square: 0.04, side: -0.037, front: -0.025 },
    // The tape lies at the upper border of the kneecap, 22 mm over its middle.
    // ESTIMATE, all four shares: no survey states the breadth or the depth there, so they are nearly those of the knee.
    // Keep both centres over the joint at the same fraction of their radius. Moving the knee behind the
    // border made a second crest behind the joint once the bones leaned in the standing pose.
    { place: 0.957, girth: { lowerThighCircumference: 1 }, usual: 0.2275, ratio: 1.115, square: 0.065, side: -0.023, front: -0.036 },
    // Surveyed knees are 0.310 of their girth broad and 0.323 deep (women), 0.304 and 0.331 (men). The marks of the bones stand on all four
    // sides, so the section under them fills its corners. As an ellipse it took the girth into its depth and stood out behind the calf.
    // ESTIMATE across builds and ages. The marked section was fitted to both spans at fixed girth over depth ratios 1.13–1.19
    // and corner fullness 0.08–0.105. Both centres sit 3.6% of a radius behind the bone.
    // The tape crosses the kneecap. The narrowest part can lie below it, before the calf widens.
    { place: 1.015, through: true, girth: { kneeCircumference: 1 }, usual: 0.2222, ratio: 1.175, square: 0.09, side: -0.01, front: -0.036 },
    // ESTIMATE across builds and ages. Between the knee and calf, 94% of maximum calf girth gives one hollow.
    // Its usual girth is 0.94 × 0.2159 of stature. The ratio lies between the knee and the calf belly.
    // The front follows the shin, so extra depth here stands out behind both heads of the gastrocnemius.
    // ESTIMATE: keep the upper calf centre two percentage points farther out than the next section at 1.261.
    { place: 1.17, girth: { calfCircumference: 0.94 }, usual: 0.203, ratio: 1.11, square: 0.04, side: -0.115, front: -0.28 },
    // The tape finds the calf where it is greatest, so on both sides of it the girth is less, and more so towards the knee, whose girth draws the line up.
    // Surveyed calves are 119 by 106 (women) and 121 by 120 (men) broad and deep. With its muscles the section comes to 0.95 between the two.
    // Its middle lies as far outside the bones as the outer line runs from the knee over the calf without a hollow.
    // ESTIMATE (all builds, sexes, ages): moderated calf side (-0.095..-0.105) and intermediate lower-calf station (1.62) smooth the soleus-to-Achilles taper while preserving knee, calf and ankle measures.
    { place: 1.261, girth: { calfCircumference: 0.983 }, usual: 0.2122, ratio: 1, square: 0.009, side: -0.095, front: -0.31 },
    { place: 1.311, girth: { calfCircumference: 1 }, usual: 0.2159, ratio: 0.99, square: 0.011, side: -0.1, front: -0.339 },
    { place: 1.361, girth: { calfCircumference: 0.987 }, usual: 0.2131, ratio: 1.005, square: 0.013, side: -0.105, front: -0.35 },
    { place: 1.62, girth: { calfCircumference: 0.48, ankleCircumference: 0.52 }, usual: 0.168, ratio: 1.18, square: 0.025, side: -0.1, front: -0.25 },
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
    // Its oblique part is the belly beside and over the kneecap, whose upper inner border it reaches (St George's 2016, ultrasound at a finger over
    // the kneecap, at its border and at its middle). With its middle at 0.7 the inner line stepped in there. ESTIMATE: fullest 45 mm over the kneecap.
    vastusMedialis: { place: 0.85, direction: 26.6, tissue: "muscle", height: 0.15, above: 0.33, below: 0.14, width: 34 },
    // Their bellies are thickest near half the femur and run down to the hollow of the knee. A short mark at 0.615 turned the back of the thigh in at a corner.
    hamstrings: { place: 0.52, direction: 264.1, tissue: "muscle", height: 0.115, above: 0.25, below: 0.33, width: 67.2 },
    // Three forms stand before the knee. The retinacula and the pads of fat beside the kneecap lead the whole front from the thigh to the shin.
    // The kneecap itself is about as high as broad, 0.47 of the knee's breadth, and the tendon of the quadriceps, as broad as the upper border of
    // the bone, runs up from it over some 75 mm. One mark as wide as the first and as high as all three stood out as a level band over
    // the knee and one under it. ESTIMATE for adults and minors of both sexes: together they hold the median line of that one mark within 2 mm.
    // ESTIMATE: of the common peak of 0.187 knee breadth, the broad pads carry 0.13 up the thigh.
    // At 0.905 they still carry 68% of their height and the patella only 5% of its own. Moving 0.02 from
    // the pads to the patella hollowed the thigh above the tendon. Below the centre a 7.5% span leaves
    // 24% of the patellar height at 9% of the shank to meet the narrower ligament.
    retinacula: { place: 1.016, direction: 90.5, tissue: "bone", bone: "kneeBreadth", height: 0.13, above: 0.18, below: 0.13, width: 36 },
    patella: { place: 1.016, direction: 90.5, tissue: "bone", bone: "kneeBreadth", height: 0.057, above: 0.065, below: 0.075, width: 22 },
    quadricepsTendon: { place: 0.951, direction: 90.5, tissue: "bone", bone: "kneeBreadth", height: 0.06, above: 0.12, below: 0.05, width: 16 },
    medialCondyle: { place: 0.977, direction: 349.4, tissue: "bone", bone: "kneeBreadth", height: 0.09, above: 0.12, below: 0.11, width: 24 },
    // The iliotibial band comes down to the outer condyle straight from the thigh.
    lateralCondyle: { place: 1.053, direction: 165.2, tissue: "bone", bone: "kneeBreadth", height: 0.09, above: 0.165, below: 0.136, width: 39.6 },
    // The head of the fibula leads the outer line from the condyle to the muscles of the calf.
    fibularHead: { place: 1.1, direction: 192, tissue: "bone", bone: "kneeBreadth", height: 0.05, above: 0.07, below: 0.15, width: 36 },
    // The joint line lies 24.4 mm under the epicondyle (doi 10.1186/s40634-023-00621-z), and the tuberosity 27.6 (women) and 30.7 (men) under
    // that line (The Knee 2018, S0968-0160(18)30109-1). At 1.084 the front came down from the kneecap within 25 mm and ended in a crease.
    // ESTIMATE: the insertion is narrower than the patella. At a 55 mm radius an 18 degree bell spans
    // 28 mm at half height. A full patellar width filled the hollow under the lower pole.
    tibialTuberosity: { place: 1.128, direction: 102, tissue: "bone", bone: "kneeBreadth", height: 0.055, above: 0.06, below: 0.107, width: 18 },
    bicepsTendon: { place: 0.975, direction: 202, tissue: "muscle", height: 0.198, above: 0.132, below: 0.096, width: 28.8 },
    // ESTIMATE (all builds, sexes, ages): moderated from 0.352 to 0.25 so the medial calf tapers smoothly into the lower shin.
    // It comes down from over the inner condyle. With 0.204 upwards its belly began in one turn below the knee.
    // ESTIMATE for all builds. The upper span reaches from the belly to the joint at the patella.
    gastrocnemiusMedial: { place: 1.28, direction: 328, tissue: "muscle", height: 0.25, above: 0.26, below: 0.28, width: 57.6 },
    gastrocnemiusLateral: { place: 1.213, direction: 245.5, tissue: "muscle", height: 0.202, above: 0.113, below: 0.172, width: 50.5 },
    soleus: { place: 1.41, direction: 250, tissue: "muscle", height: 0.201, above: 0.137, below: 0.142, width: 61.1 },
    peroneal: { place: 1.395, direction: 183.3, tissue: "muscle", height: 0.17, above: 0.487, below: 0.199, width: 41.3 },
    shin: { place: 1.33, direction: 54.1, tissue: "bone", bone: "kneeBreadth", height: 0.12, above: 0.298, below: 0.562, width: 38.4 },
    achilles: { place: 1.974, direction: 262.3, tissue: "muscle", height: 0.255, above: 0.11, below: 0.119, width: 18 },
    // The tendon goes back to the heel bone, on whose hind face it ends some 45 mm over the ground. ESTIMATE for all builds, sexes and ages: without
    // it the leg stood upright into the foot, and the heel under it was a bulb behind a tight notch.
    calcanealInsertion: { place: 2.04, direction: 268, tissue: "bone", bone: "bimalleolarBreadth", height: 0.1, above: 0.075, below: 0.035, width: 40 },
    // ESTIMATE across builds and ages. The peaks on the skin lie about 6 mm apart front to
    // back on a 70 mm ankle. Twice that stagger let oblique jaws slip past both peaks.
    medialMalleolus: { place: 1.976, direction: 4, tissue: "bone", bone: "bimalleolarBreadth", height: 0.05, above: 0.06, below: 0.04, width: 35 },
    lateralMalleolus: { place: 2, direction: 186, tissue: "bone", bone: "bimalleolarBreadth", height: 0.05, above: 0.06, below: 0.04, width: 35 },
  },
  layer: [
    { place: 0, female: 1.13, male: 0.68 },
    { place: 1, female: 0.7, male: 0.45 },
    { place: 1.4, female: 0.9, male: 0.5 },
    { place: 1.95, female: 0.4, male: 0.3 },
  ],
  // The root lies at the seat, wherever the person has it. Above it the end is as deep under the trunk after 30 mm as the trunk is under the
  // thigh as far below (`sinkHumanFloor`). ESTIMATE for adults and minors of both sexes.
  reach: { from: -0.171, root: -0.071, to: 2.16, depth: 0.6, upright: true },
};
