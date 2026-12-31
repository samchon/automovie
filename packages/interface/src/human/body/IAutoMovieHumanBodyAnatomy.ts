import type { AutoMovieHumanSex } from "../parameters/AutoMovieHumanSex";

/**
 * The body's measures: stature, tapes, segment lengths, skeletal breadths,
 * landmark heights and composition, each a published measurement at a published
 * site.
 *
 * Every field is optional: an omitted field takes the default
 * `AutoMovieHumanBodyAnatomy.resolve` derives from the same person's sex,
 * stature and tapes by a regression fitted on public survey data, so every
 * person carries every measure. A paired site takes the right side, as ISO
 * 7250-1 and ANSUR II do. Lengths are millimetres.
 *
 * Population figures are the female and male mean (SD) of the named survey:
 * ANSUR 1988 (Gordon et al. 1989, NATICK/TR-89/044, 2,208 women and 1,774 men),
 * ANSUR II (Gordon et al. 2014, NATICK/TR-15/007) and the body dimensions data
 * of Heinz et al. (2003, J Stat Educ 11(2), 260 women and 247 men, skeletal
 * breadths given there as the sum of both sides and here per side). A measure far
 * from them is taken as given and named in a warning.
 */
export interface IAutoMovieHumanBodyAnatomy {
  /**
   * Sex whose survey statistics derive the omitted measures and whose table the
   * shape priors take, a choice rather than a blend. Omitted, it is female.
   */
  sex?: AutoMovieHumanSex;

  /**
   * Stature: the vertex above the standing surface, standing erect (ISO 7250-1
   * 6.1.2; ANSUR II). ANSUR II: 1628.5 (64.2) and 1756.2 (68.6).
   *
   * @exclusiveMinimum 0
   */
  stature?: number;

  /**
   * Bust (chest) girth: horizontal at the bust point, the most anterior point
   * of the bust or chest (ISO 8559-1 5.3.4). ANSUR 1988: 907.1 (63.5) and 991.4
   * (69.1).
   *
   * @exclusiveMinimum 0
   */
  chestCircumference?: number;

  /**
   * Under bust girth: horizontal at the inframammary fold (ISO 8559-1 5.3.8;
   * ANSUR 1988 chest circumference below the bust). ANSUR 1988: 769.7 (51.0)
   * and 926.1 (65.5).
   *
   * @exclusiveMinimum 0
   */
  underbustCircumference?: number;

  /**
   * Natural waist girth: horizontal at the torso's least girth between the
   * lowest rib and the iliac crest (ANSUR 1988 natural waist circumference).
   * ANSUR 1988: 725.5 (63.0) and 839.9 (74.0).
   *
   * @exclusiveMinimum 0
   */
  waistCircumference?: number;

  /**
   * Maximum front-to-back thickness of the right rectus abdominis at the
   * level of the navel, in millimetres, excluding its sheath. Measure the
   * relaxed muscle lying face up at the end of a normal exhalation without
   * pressing the abdomen. When omitted the trunk estimates its relief.
   *
   * @exclusiveMinimum 0
   */
  rectusAbdominisThickness?: number;

  /**
   * Thickness of the fat between the inner skin surface and the anterior
   * rectus sheath, in millimetres, 50 mm to the right of the navel at its
   * height. Measure lying face up at the end of a normal exhalation without
   * compression. When omitted the trunk estimates the covering layer.
   *
   * @exclusiveMinimum 0
   */
  abdominalSubcutaneousFatThickness?: number;

  /**
   * Transverse chord of one breast attachment on the bare rib section at the bust point, in millimetres.
   *
   * @exclusiveMinimum 0
   */
  breastBaseWidth?: number;

  /**
   * Standing height of the inframammary fold below the bust point, in millimetres above the floor.
   *
   * @exclusiveMinimum 0
   */
  breastFoldHeight?: number;

  /**
   * Radial projection from the rib wall at the breast apex, in millimetres.
   *
   * @exclusiveMinimum 0
   */
  breastProjection?: number;

  /**
   * Projection halfway up the upper pole on the apex meridian, as a percentage of peak projection.
   *
   * @minimum 0
   * @maximum 100
   */
  breastUpperFullness?: number;

  /**
   * Maximum downward displacement of the lower pole from its undraped station, in millimetres.
   *
   * @minimum 0
   */
  breastSag?: number;

  /**
   * Frontal tangent angle at the side neck point, in degrees outward from the downward vertical.
   *
   * @minimum 0
   * @maximum 90
   */
  trapeziusSlope?: number;

  /**
   * Distance down the relaxed humerus from acromial height to the deltoid crest, in millimetres.
   *
   * @exclusiveMinimum 0
   */
  deltoidHeight?: number;

  /**
   * Rear-view horizontal span from the midline to the outer end of one gluteal fold, in millimetres.
   *
   * @exclusiveMinimum 0
   */
  glutealFoldLength?: number;

  /**
   * Top hip girth: horizontal midway between the waist and hip levels (ISO
   * 8559-1 5.3.12). It sets the girth of the trunk there. No survey takes it;
   * absent, the waist and hip girths size the trunk between them.
   *
   * @exclusiveMinimum 0
   */
  highHipCircumference?: number;

  /**
   * Hip girth: horizontal at the buttocks' greatest posterior projection (ISO
   * 8559-1 5.3.13; ANSUR 1988 buttock circumference). ANSUR 1988: 966.9 (60.2)
   * and 983.7 (62.2).
   *
   * @exclusiveMinimum 0
   */
  hipCircumference?: number;

  /**
   * Neck base girth: in one plane across the back at cervicale, over both side
   * neck points and across the front of the neck above suprasternale (ANSUR
   * 1988). The girth of ISO 8559-1 5.3.3 runs through the front neck point and
   * is a longer one. ANSUR 1988: 346.2 (16.3) and 408.4 (20.5).
   *
   * @exclusiveMinimum 0
   */
  neckBaseCircumference?: number;

  /**
   * Neck girth: just below the thyroid cartilage, perpendicular to the neck's
   * axis (ISO 8559-1 5.3.2; ANSUR II). ANSUR II: 329.8 (19.2) and 397.6 (25.8).
   *
   * @exclusiveMinimum 0
   */
  neckCircumference?: number;

  /**
   * Bust point width: the straight breadth between the bust points (ISO 8559-1
   * 5.2.3; ANSUR 1988 bustpoint-to-bustpoint breadth). ANSUR 1988: 184.8 (16.2)
   * and 215.9 (18.9).
   *
   * @exclusiveMinimum 0
   */
  bustPointWidth?: number;

  /**
   * Back neck point to waist: over the back's median skin from cervicale to the
   * natural waist (ISO 8559-1 5.4.5; ANSUR 1988 natural waist back length).
   * ANSUR 1988: 367.3 (25.0) and 412.0 (23.2).
   *
   * @exclusiveMinimum 0
   */
  backNeckToWaist?: number;

  /**
   * Across back shoulder width: shoulder point to shoulder point over the back
   * neck point (ISO 8559-1 5.4.3). The biacromial breadth holds the shoulder
   * points apart, so this width sets that breadth where none is stated. Beside a
   * stated breadth it changes nothing, and a drawn width that differs from it is
   * named in a diagnostic.
   *
   * @exclusiveMinimum 0
   */
  acrossBackShoulderWidth?: number;

  /**
   * Side neck point to bust point over the skin (ISO 8559-1 5.4.10; ANSUR 1988
   * neck to bust point length). ANSUR 1988: 268.0 (22.3) and 272.4 (18.1).
   *
   * @exclusiveMinimum 0
   */
  sideNeckToBustPoint?: number;

  /**
   * Acromion to the upper palpable edge of the radial head. Measure with the
   * arm hanging. Abduction shortens the distance as the acromion moves toward
   * the radiale. ANSUR II: 311.2 (17.2) and 335.2 (17.5).
   *
   * @exclusiveMinimum 0
   */
  upperArmLength?: number;

  /**
   * Radiale to the tip of the radial styloid process. ANSUR II: 241.3 (15.2)
   * and 267.9 (15.4).
   *
   * @exclusiveMinimum 0
   */
  forearmLength?: number;

  /**
   * Relaxed upper arm girth midway between acromion and olecranon, arm hanging
   * (NHANES mid-upper arm circumference). NHANES 2015-2018, 20 to 29 years: 315
   * and 341 (means).
   *
   * @exclusiveMinimum 0
   */
  upperArmCircumference?: number;

  /**
   * Axillary arm circumference, mm: the circumference of the upper arm
   * perpendicular to its long axis at the level of the axilla, a taut tape
   * (ANSUR 1988 ARM CIRC-AXILLARY, Gordon et al. 1989 NATICK/TR-89/044). ANSUR
   * 1988: women 291.6 (24.4), men 335.0 (27.1). Absent, it resolves to the
   * upper arm circumference, which keeps the arm's documented law (the upper
   * arm leaves its shoulder port at the mid-arm girth, flat to the mid-arm
   * site).
   *
   * @exclusiveMinimum 0
   */
  axillaryArmCircumference?: number;

  /**
   * Elbow girth over the olecranon, arm extended (ANSUR 1988 elbow
   * circumference). ANSUR 1988: 238.3 (13.4) and 277.1 (15.3).
   *
   * @exclusiveMinimum 0
   */
  elbowCircumference?: number;

  /**
   * Relaxed maximum forearm girth below the elbow (Heinz et al. 2003 forearm
   * girth, extended, palm up). Heinz 2003: 237.6 (16.8) and 282.4 (17.8).
   *
   * @exclusiveMinimum 0
   */
  forearmCircumference?: number;

  /**
   * Wrist girth over stylion (ANSUR II wrist circumference). ANSUR II: 154.8
   * (7.8) and 175.9 (9.0).
   *
   * @exclusiveMinimum 0
   */
  wristCircumference?: number;

  /**
   * Forearm skin breadth, mm: a caliper's light-contact reading across the
   * forearm along the epicondyle line, at Perry et al. 2021's station 0.2
   * radiale-stylion distal of radiale, arm hanging, palm forward. It sets the
   * section of the forearm there, and the forearm girth stays. Absent, the
   * girth alone sizes the section, whose shape is that of every adult.
   *
   * @exclusiveMinimum 0
   */
  forearmBreadth?: number;

  /**
   * Forearm skin depth, mm: the same caliper across the epicondyle line at the
   * same station. It sets the section as the breadth does, with it or alone.
   *
   * @exclusiveMinimum 0
   */
  forearmDepth?: number;

  /**
   * Wrist skin breadth over stylion, mm: a caliper's light-contact reading
   * along the styloid line (the skin's, not the bony bistyloid `wristBreadth`).
   * Absent, the ellipse of the wrist girth at Perry's circularity 0.674, its
   * breadth.
   *
   * @exclusiveMinimum 0
   */
  wristSkinBreadth?: number;

  /**
   * Wrist skin depth over stylion, mm: the same caliper across the styloid
   * line. Absent, the same ellipse's depth.
   *
   * @exclusiveMinimum 0
   */
  wristDepth?: number;

  /**
   * Hand circumference over metacarpals II to V, thumb excluded (ANSUR 1988
   * hand circumference at metacarpale). ANSUR 1988: 186.2 (8.5) and 213.8
   * (9.7).
   *
   * @exclusiveMinimum 0
   */
  handCircumference?: number;

  /**
   * Inside leg length: crotch height less the outer ankle point's height (ISO
   * 8559-1 5.7.6). ANSUR 1988 crotch height less lateral malleolus height:
   * 710.8 and 770.1 (means).
   *
   * @exclusiveMinimum 0
   */
  inseam?: number;

  /**
   * Thigh girth: horizontal at the widest part of the thigh below the gluteal
   * fold (ISO 8559-1 5.3.20; ANSUR 1988 proximal thigh circumference, just
   * below the gluteal furrow). ANSUR 1988: 580.3 (45.1) and 596.5 (49.3).
   *
   * @exclusiveMinimum 0
   */
  thighCircumference?: number;

  /**
   * Lower thigh circumference: at suprapatella, the upper border of the
   * patella, perpendicular to the thigh's axis, standing (ANSUR II lower thigh
   * circumference). It is the thigh's tape just above the knee. ANSUR II: 400.7
   * (35.2) and 409.3 (31.9).
   *
   * @exclusiveMinimum 0
   */
  lowerThighCircumference?: number;

  /**
   * Knee girth: horizontal at mid-patella (ISO 8559-1 5.3.22; ANSUR 1988 knee
   * circumference). ANSUR 1988: 365.2 (23.3) and 386.4 (22.1).
   *
   * @exclusiveMinimum 0
   */
  kneeCircumference?: number;

  /**
   * Calf girth: horizontal at the widest part of the calf (ISO 8559-1 5.3.24;
   * ANSUR II). ANSUR II: 373.3 (28.5) and 392.3 (29.7).
   *
   * @exclusiveMinimum 0
   */
  calfCircumference?: number;

  /**
   * Biacromial breadth: acromion to acromion, the lateral edges of the acromial
   * processes, a bony breadth by caliper (ISO 7250-1 6.2.7; ANSUR II biacromial
   * breadth). It fixes the shoulder tip, the point the ISO 8559-1 5.4.3 across
   * back shoulder width projects to the skin. ANSUR 1988: 362.6 (17.4) and
   * 397.0 (18.0).
   *
   * @exclusiveMinimum 0
   */
  biacromialBreadth?: number;

  /**
   * Acromial height: the right acromion above the standing surface (ISO 7250-1
   * 6.1.4 shoulder height; ANSUR II acromial height). ANSUR II: 1335.1 (58.1)
   * and 1440.7 (63.3).
   *
   * @exclusiveMinimum 0
   */
  acromialHeight?: number;

  /**
   * Cervicale height: the tip of the seventh cervical vertebra's spinous
   * process above the standing surface (ANSUR II cervicale height). With
   * stature and head height it fixes the neck's span. ANSUR II: 1395.7 (59.5)
   * and 1517.3 (63.3).
   *
   * @exclusiveMinimum 0
   */
  cervicaleHeight?: number;

  /**
   * Side neck point height: the side neck point, where the neck base meets the
   * shoulder's top line, above the standing surface (ANSUR 1988 lateral neck
   * height; the ISO 8559-1 side neck point). It stands 62.9 (11.1) mm above the
   * acromion in women and 67.0 (11.7) in men. ANSUR 1988: 1396.5 (58.4) and
   * 1509.5 (61.6).
   *
   * @exclusiveMinimum 0
   */
  sideNeckPointHeight?: number;

  /**
   * Suprasternale height: the jugular notch, ISO 8559-1's front neck point,
   * above the standing surface (ANSUR 1988 and ANSUR II suprasternale height).
   * ANSUR 1988: 1330.3 (56.0) and 1438.4 (59.3).
   *
   * @exclusiveMinimum 0
   */
  suprasternaleHeight?: number;

  /**
   * Axilla height: the lowest point of the armpit's skin above the standing
   * surface, arm hanging (ANSUR II axilla height). ANSUR II: 1239.0 (55.8) and
   * 1329.1 (59.5).
   *
   * @exclusiveMinimum 0
   */
  axillaHeight?: number;

  /**
   * Chest breadth: across the rib cage under the arms at the chest
   * circumference's level, by beam caliper at the maximum point of quiet
   * respiration (ANSUR 1988 chest breadth), the front outline's knot there.
   * ANSUR 1988: 279.6 (19.7) and 321.5 (25.5). ANSUR II takes its chest breadth
   * at maximum inspiration with tissue compressed, a different measure: 577 of
   * its 4,082 men have a chest girth above the box of that breadth and their
   * chest depth, against none in ANSUR 1988
   * (`test_human_survey_box_consistency`).
   *
   * @exclusiveMinimum 0
   */
  chestBreadth?: number;

  /**
   * Chest depth: horizontal, from the most anterior point of the chest, the
   * bust in women, to the back, at the chest circumference's level, standing
   * (ANSUR 1988 and ANSUR II chest depth). With the chest breadth it is the
   * chest's box, the side outline's knot at that level. ANSUR 1988: 239.4
   * (21.1) and 243.2 (21.5); ANSUR II: 247.4 and 253.8 (means).
   *
   * @exclusiveMinimum 0
   */
  chestDepth?: number;

  /**
   * Natural waist height: the level of the waist circumference above the
   * standing surface (ANSUR 1988 waist height, natural indentation: the torso's
   * greatest lateral indentation, or midway between the tenth rib and
   * iliocristale where none is clear). The waist breadth and depth are taken at
   * this level. ANSUR 1988: 1056.5 (51.7) and 1127.1 (52.0), at or just above
   * the tenth rib (1044 and 1121) and 74 and 68 mm above the navel.
   *
   * @exclusiveMinimum 0
   */
  waistHeight?: number;

  /**
   * Waist breadth: the torso's horizontal breadth at the natural waist, the
   * waist circumference's level, standing, tissue uncompressed; the front
   * outline's knot there. ANSUR 1988 and ANSUR II take the waist breadth at the
   * navel (ANSUR II: 299.9 and 326.4, means), so the default is a derivation.
   * Women have 0.359 of the natural waist girth (Clauser et al. 1972), 260.5 at
   * the surveyed girth. Men follow the navel section's breadth-on-girth law
   * (ANSUR 1988), 302.1 (23.6) at the surveyed girth.
   *
   * @exclusiveMinimum 0
   */
  waistBreadth?: number;

  /**
   * Waist depth: horizontal, abdomen to back, at the natural waist, the waist
   * circumference's level, standing; the side outline's knot there. ANSUR II
   * takes it at the navel (213.0 and 237.8, means), so the default is a
   * derivation. Women have 0.253 of the natural waist girth (Clauser et al.
   * 1972), 183.6 at the surveyed girth. Men follow the navel section's
   * depth-on-girth law (ANSUR 1988), 220.0 (20.5) at the surveyed girth.
   *
   * @exclusiveMinimum 0
   */
  waistDepth?: number;

  /**
   * Hip breadth: horizontal, between the outermost skin of both sides at the
   * buttock height, standing, soft tissue included (ANSUR 1988 hip breadth,
   * NATICK/TR-90/032 pp. 22 and 37; ANSUR II, NATICK/TR-15/007 pp. 26 and 127).
   * The thighs may be broader below that level. ANSUR 1988: 342.7 (22.4) and
   * 341.8 (20.3); ANSUR II: 353.8 (26.7) and 345.7 (24.2).
   *
   * @exclusiveMinimum 0
   */
  hipBreadth?: number;

  /**
   * Buttock depth: horizontal, from the abdomen to the buttocks' maximum
   * posterior protrusion, at the buttock circumference's level, standing (ANSUR
   * 1988 and ANSUR II buttock depth). It is the side outline's knot at that
   * level. ANSUR 1988: 227.1 (21.0) and 248.6 (20.7); ANSUR II: 232.9 (24.3)
   * and 245.8 (26.5).
   *
   * @exclusiveMinimum 0
   */
  buttockDepth?: number;

  /**
   * Buttock height: the level of the buttocks' maximum posterior protrusion
   * above the standing surface, standing (ANSUR II buttock height). The hip
   * girth, the hip breadth and the buttock depth are taken at this level, and
   * the top hip girth midway between it and the natural waist. Absent, it lies
   * above the crotch by a share of the stature. ANSUR II: 833.7 and 887.9
   * (means).
   *
   * @exclusiveMinimum 0
   */
  buttockHeight?: number;

  /**
   * Bideltoid breadth: the maximum horizontal breadth across the deltoid
   * muscles, upper arms hanging against the sides, a soft-tissue breadth (ISO
   * 7250-1 6.2.8; ANSUR 1988 and ANSUR II bideltoid breadth, seated). It is the
   * arms' lateral outline at the deltoids, the shoulder width the front view
   * shows; bideltoid over hip breadth is 1.28 in ANSUR II women and 1.48 in
   * men, the outline's V-taper. ANSUR 1988: 432.6 (22.6) and 491.8 (25.9);
   * ANSUR II: 450.3 (28.7) and 510.4 (32.5).
   *
   * @exclusiveMinimum 0
   */
  bideltoidBreadth?: number;

  /**
   * Bicristal breadth: between the highest palpable points of the two iliac
   * crests, tissue firmly compressed, a bony breadth by caliper (ANSUR II
   * bicristal breadth; ANSUR 1988 takes none). It places the iliac crests in
   * the skeleton and is not a knot of the skin's outline. ANSUR II: 273.3
   * (22.3) and 275.4 (17.5).
   *
   * @exclusiveMinimum 0
   */
  bicristalBreadth?: number;

  /**
   * Humerus biepicondylar breadth: between the medial and lateral epicondyles
   * of the humerus, elbow flexed 90 degrees, caliper with firm pressure (ISAK
   * humerus breadth; NHANES III elbow breadth). It is the bone the elbow's
   * girth wraps, so the epicondyles' relief is its half less the tube's radius.
   * Heinz 2003: 61.9 (4.2) and 72.3 (4.4).
   *
   * @exclusiveMinimum 0
   */
  elbowBreadth?: number;

  /**
   * Bistyloid breadth: between the radial and ulnar styloid processes, by
   * caliper with firm pressure (ISAK wrist breadth; NHANES III wrist breadth).
   * Heinz 2003: 49.4 (3.3) and 56.3 (3.2).
   *
   * @exclusiveMinimum 0
   */
  wristBreadth?: number;

  /**
   * Femur biepicondylar breadth: between the medial and lateral epicondyles of
   * the femur, knee flexed 90 degrees, caliper with firm pressure (ISAK femur
   * breadth). Heinz 2003: 90.5 (6.0) and 97.8 (5.4).
   *
   * @exclusiveMinimum 0
   */
  kneeBreadth?: number;

  /**
   * Bimalleolar breadth: between the most medial point of the medial malleolus
   * and the most lateral point of the lateral malleolus, standing (ANSUR 1988
   * and ANSUR II bimalleolar breadth). ANSUR 1988: 64.4 (3.1) and 72.8 (3.9).
   *
   * @exclusiveMinimum 0
   */
  bimalleolarBreadth?: number;

  /**
   * Ankle circumference: the minimum horizontal girth of the leg above the
   * malleoli (ANSUR II ankle circumference). ANSUR II: 215.7 (14.9) and 229.3
   * (14.6).
   *
   * @exclusiveMinimum 0
   */
  ankleCircumference?: number;

  /**
   * Heel breadth: the maximum breadth of the heel behind the malleoli, standing
   * (ANSUR 1988 heel breadth). ANSUR 1988: 63.0 (4.8) and 70.1 (5.3).
   *
   * @exclusiveMinimum 0
   */
  heelBreadth?: number;

  /**
   * Ball-of-foot length: the back of the heel to the head of the first
   * metatarsal, along the foot's axis, standing (ANSUR II ball of foot length).
   * It places the metatarsal heads. ANSUR 1988: 179.4 (9.6) and 196.0 (10.5);
   * ANSUR II: 182.1 (9.6) and 200.9 (10.5).
   *
   * @exclusiveMinimum 0
   */
  ballOfFootLength?: number;

  /**
   * Ball-of-foot circumference: the girth of the foot over the first and fifth
   * metatarsal heads, standing (ANSUR II ball of foot circumference). It wraps
   * the forefoot's section at the metatarsal heads, so it fixes the forefoot's
   * fullness with the foot breadth there. ANSUR II: 228.1 (11.8) and 252.0
   * (12.9).
   *
   * @exclusiveMinimum 0
   */
  ballOfFootCircumference?: number;

  /**
   * Heel-ankle circumference: the girth under the base of the heel, where the
   * heel first meets the floor, and over the crease between foot and leg at the
   * front of the ankle, standing (ANSUR II heel ankle circumference); the
   * foot's diagonal girth, which bounds the dorsum's height at the ankle's
   * front. ANSUR II: 310.3 (15.3) and 343.5 (16.6).
   *
   * @exclusiveMinimum 0
   */
  heelAnkleCircumference?: number;

  /**
   * Gluteal furrow height: the lowest point of the gluteal fold above the
   * standing surface (ANSUR 1988 gluteal furrow height). The ISO 8559-1 5.3.20
   * thigh girth is sought just below this level. ANSUR 1988: 744.3 (43.0) and
   * 814.4 (45.6).
   *
   * @exclusiveMinimum 0
   */
  glutealFurrowHeight?: number;

  /**
   * Mid-patella height: the centre of the kneecap above the standing surface,
   * the level of the knee girth (ISO 8559-1 5.3.22; ANSUR II midpatella
   * height). Absent, the leg takes ANSUR II's relation on stature (0.276 S
   * women, 0.278 S men).
   *
   * @exclusiveMinimum 0
   */
  midpatellaHeight?: number;

  /**
   * Calf height: the level of the maximum horizontal circumference of the calf
   * above the standing surface (ANSUR 1988 (29)); the calf girth is taken
   * there. Absent, the leg places it by its own fibular relation.
   *
   * @exclusiveMinimum 0
   */
  calfHeight?: number;

  /**
   * Crotch length: from the navel's level at the front midline, down over the
   * skin through the crotch and up the back midline to the same level (ANSUR II
   * crotch length, omphalion). With its posterior part it places the perineum
   * along the trunk's median section. ANSUR II: 620.8 (42.4) and 622.3 (46.7).
   *
   * @exclusiveMinimum 0
   */
  crotchLength?: number;

  /**
   * Posterior crotch length: the crotch length's part from the crotch point up
   * the back midline to the navel's level (ANSUR II crotch length, posterior,
   * omphalion); less than the crotch length. ANSUR II: 341.9 (28.6) and 355.9
   * (29.5), 0.551 (SD 0.033) and 0.573 (0.037) of the crotch length.
   *
   * @exclusiveMinimum 0
   */
  posteriorCrotchLength?: number;

  /**
   * Thoracic kyphotic angle, degrees: the angle between the back surface's
   * sagittal tangents at the cervicothoracic (ICT) and thoracolumbar (ITL)
   * inflection points, standing relaxed (DIERS formetric surface topography).
   * Reference Values for 3D Spinal Posture Based on Videorasterstereographic
   * Analyses of Healthy Adults, Bioengineering 2022 (PMC9774435), Table 4, 201
   * adults aged 18 to 70: 50.1 (8.2) and 49.6 (8.6).
   *
   * @minimum 0
   * @maximum 180
   */
  kyphoticAngle?: number;

  /**
   * Lumbar lordotic angle, degrees: the angle between the back surface's
   * sagittal tangents at the thoracolumbar (ITL) and lumbosacral (ILS)
   * inflection points, standing relaxed (DIERS formetric surface topography).
   * Same source as the kyphotic angle: 44.0 (8.5) and 34.9 (7.3).
   *
   * @minimum 0
   * @maximum 180
   */
  lordoticAngle?: number;

  /**
   * Craniovertebral angle, degrees: the angle above the horizontal of the line from the
   * seventh cervical spinous process to the tragus, standing at ease. Smaller is a head
   * carried further forward. About 48 to 50 in adults, falling 1.6 degrees a decade
   * (Zárate-Tejero et al. 2024, Appl Sci 14:8639). Absent: 48.9 (Raine and Twomey 1997).
   *
   * @minimum 0
   * @maximum 180
   */
  craniovertebralAngle?: number;

  /**
   * The hip joints' centre forward of the midpoint of the ankles, standing, mm: negative behind it.
   * Absent: a share of the stature that puts it before them, as surveyed adults stand.
   */
  hipForward?: number;

  /**
   * Cervicale's skin forward of the midpoint of the ankles, standing, mm: negative behind it.
   * Absent: a share of the stature that puts it behind.
   */
  cervicaleForward?: number;

  /**
   * Thumb breadth: the maximum breadth of the thumb at its interphalangeal
   * joint (ISO 7250-1 6.3.16; ANSUR 1988 thumb breadth). ANSUR 1988: 20.7 (1.3)
   * and 24.1 (1.4).
   *
   * @exclusiveMinimum 0
   */
  thumbBreadth?: number;

  /**
   * Whole-body fat mass over body mass, percent, by dual-energy X-ray
   * absorptiometry (Kelly et al. 2009, PLoS ONE 4(9):e7038). Omitted, it is the
   * US Navy circumference estimate from the person's neck, waist, hip and
   * stature (Hodgdon and Beckett 1984, NHRC report 84-11 and 84-29).
   *
   * @minimum 0
   * @maximum 100
   */
  bodyFatPercentage?: number;
}
