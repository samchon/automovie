import {
  AutoMovieArchetypeCoat,
  AutoMovieArchetypeHoodie,
  AutoMovieArchetypeShirt,
  AutoMovieArchetypeTrousers,
  AutoMovieArchetypeUnderwear,
} from "@automovie/archetypes";
import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentCoverage,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer } from "../../../generation/body/measurement/AutoMovieHumanGarmentWearer";

/** Clothes that the capture draws over trousers. */
export type HumanOutfit = "shirt" | "coat" | "hoodie";

/**
 * Cut an outfit to the measures of a person's own skin.
 *
 * `shirt` is trousers and a shirt with rolled sleeves, a collar and a chest pocket.
 * `coat` adds a belted coat over both. `hoodie` is trousers and a pullover with its drawstrings.
 *
 * @param wearer The neutral skin, looking along `+X`.
 * @param measurement What `AutoMovieHumanGarmentWearer` measured on it.
 * @param anatomy Girths of the arm and the knee, which that measurement leaves out.
 * @param outfit The layers to wear.
 * @param headCircumference The person's head circumference in millimetres.
 */
export function declareHumanOutfit(
  wearer: IAutoMovieDressingSurface,
  { waist, measures: m }: AutoMovieHumanGarmentWearer.IMeasurement,
  { upperArmCircumference, handCircumference, kneeCircumference }: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
  headCircumference: number,
): IAutoMovieDressing {
  function joint(name: keyof typeof wearer.joints): IAutoMovieVector3 {
    const found: IAutoMovieVector3 | undefined = wearer.joints[name];
    if (!found) throw new Error(`An outfit needs the joint ${name}.`);
    return found;
  }
  if (upperArmCircumference === undefined || handCircumference === undefined || kneeCircumference === undefined)
    throw new Error("An outfit needs the girths of the arm, the hand and the knee.");
  const arm: IAutoMovieVector3 = joint("leftUpperArm");
  const elbow: IAutoMovieVector3 = joint("leftLowerArm");
  const hand: IAutoMovieVector3 = joint("leftHand");
  const neck: IAutoMovieVector3 = joint("neck");
  const slope = { front: m.shoulderSlopeFront, back: m.shoulderSlopeBack };
  const shoulder: number = m.shoulderToShoulder / 2;
  // The side neck points stand level with the joint of the neck, and the tips lie below them by the slope that is seen.
  const tip: number = neck.y - AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(m.shoulderSlope)) * (shoulder - HALF_NECK);
  const armpit: number = tip - waist.y - m.waistToArmpit;
  const fork: number = m.waistToUpperLeg * 1.02;

  // A sleeve points between the bent elbow and wrist. Every top follows the same arm.
  const aim: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(elbow, hand), 0.5);
  const armGirth: number = upperArmCircumference / 1000;
  const passage: number = handCircumference / 1000;
  const lengthToWrist: number = AutoMovieGeometryVector3.distance(arm, elbow) + AutoMovieGeometryVector3.distance(elbow, hand) + 0.02;
  const lowered: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(arm.y - aim.y, arm.z - aim.z));
  const forward: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.asin((aim.x - arm.x) / AutoMovieGeometryVector3.distance(arm, aim)));
  const reach: number = AutoMovieGeometryVector3.distance(arm, hand) - 0.05;
  type Top = Omit<AutoMovieArchetypeShirt.IParams, "stations" | "frontDrop">;

  /** What a shirt, a coat and a hoodie share, each wider and longer than the one below. */
  function top(
    ease: number,
    length: number,
    fabric: IAutoMovieGarmentFabric = TWILL,
    collar: number = 0.05,
  ): Top {
    // As in FreeSewing's body block: the width of a neckline and its depth behind from the
    // girth of the neck, by default with 5% of ease.
    const halfNeck: number = m.neck * (1 + collar) / 4.8;
    // A slim armpit alone gives an armhole shorter than its sleeve is wide, whose cap
    // would have no height. An estimated share of the arm's girth keeps it deep enough.
    const depth: number = Math.max(armpit, 0.6 * armGirth) + ease / 2;
    const torso: number = tip - waist.y + m.waistToSeat + length;
    return {
      left: {
        shoulder: shoulder + ease / 4, arm: armGirth, ease: 0.04 + ease,
        length: lengthToWrist, cuff: passage + 0.03 + ease / 2, passage, lowered, forward, reach,
      },
      chest: halves(m.chest), chestEase: halves(4 * ease),
      hip: halves(m.seat), hipEase: halves(4 * ease),
      // Without darts a narrower waist would put all of its flare into the side seams, so
      // the sides run straight to the hem.
      levels: [],
      allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
      density: fabric.density, torso, depth, slope,
      halfNeck: halfNeck + ease / 4, backDrop: 0.05 * m.neck,
      placket: 0.015, band: 0.05, segments: 8, spacing: SPACING,
    };
  }
  /** How far the sides of a garment's neck lie above the tips of its shoulders in front. */
  function rise(cut: Pick<Top, "left" | "halfNeck">): number {
    return AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(slope.front)) * (cut.left.shoulder - cut.halfNeck);
  }
  /**
   * Buttons from above the hem to below the neck. One stands level with the bust, where the
   * front pulls the most, and the others at equal steps below and above it.
   */
  function buttons(cut: Pick<Top, "left" | "halfNeck" | "torso"> & { frontDrop: number }, count: number): number[] {
    const neck: number = cut.torso + rise(cut);
    const [low, high, bust]: [number, number, number] = [0.1, neck - cut.frontDrop - 0.015, neck - m.hpsToBust];
    // A front that ends below the bust has nothing to hold there.
    if (bust <= low || bust >= high)
      return Array.from({ length: count }, (_: unknown, i: number): number => low + (high - low) * i / (count - 1));
    const below: number = Math.max(1, Math.min(count - 2, Math.round((count - 1) * (bust - low) / (high - low))));
    return Array.from({ length: count }, (_: unknown, i: number): number => i <= below
      ? low + (bust - low) * i / below : bust + (high - bust) * (i - below) / (count - 1 - below));
  }

  function layer(
    id: string,
    garment: IAutoMovieGarmentDeclaration,
    at: IAutoMovieVector3,
    color: IAutoMovieDressing.ILayer["color"],
    stretch: number,
    fabric: IAutoMovieGarmentFabric = TWILL,
  ): IAutoMovieDressing.ILayer {
    return {
      id, fabric, clearance: 0.001, stretch, at, color, garment,
      ...(garment.closures?.length
        ? { fastened: garment.closures.map((closure: IAutoMovieGarmentDeclaration.IClosure): string => closure.id) }
        : {}),
    };
  }
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: m.upperLeg, ease: 0.08, knee: waist.y - fork - joint("leftLowerLeg").y,
    // Straight legs. With a knee as close as the thigh the pieces flare from there to the seat
    // by twice the slope of the body, and the side seam is up to 5% too long to lie on it.
    kneeGirth: kneeCircumference / 1000 + 0.08, hem: 0.4, passage: 0.34,
    inseam: waist.y - fork - joint("leftFoot").y,
  };
  const waistArcs: AutoMovieArchetypeTrousers.IQuarters = halves(m.waist, m.waistBack);
  const seat: AutoMovieArchetypeTrousers.IQuarters = halves(m.seat, m.seatBack);
  const waistEase: AutoMovieArchetypeTrousers.IQuarters = halves(WAIST_EASE * m.waist);
  const seatEase: AutoMovieArchetypeTrousers.IQuarters = halves(SEAT_EASE * m.seat);
  const centre: AutoMovieArchetypeTrousers.IFaces = { front: 0.01, back: CENTRE_BACK };

  // Reserve the side seam's reach before assigning a dart, as in GarmentCode's trousers.
  // The straight chord of the measured side gives an upper bound on its horizontal run.
  const side: number = m.waistToSeatSide > m.waistToSeat
    ? Math.sqrt((m.waistToSeatSide - m.waistToSeat) * (m.waistToSeatSide + m.waistToSeat))
    : 0;
  const darts: AutoMovieArchetypeTrousers.IDart[] = [];
  for (const face of ["front", "back"] as const) {
    const quarter: keyof AutoMovieArchetypeTrousers.IQuarters = `${face}Left`;
    const finished: number = waistArcs[quarter] + waistEase[quarter];
    const intake: number = seat[quarter] + seatEase[quarter] - finished - centre[face] - side;
    if (intake <= 0) continue;
    // Both sides share these tapes. Centre the dart on the open waist, between the seams.
    const middle: number = (finished + intake) / 2;
    const depth: number = (face === "front" ? 0.45 : 0.5) * m.waistToSeat;
    darts.push({ quarter, centre: middle, intake, depth }, { quarter: `${face}Right`, centre: middle, intake, depth });
  }
  const trousers: IAutoMovieDressing.ILayer = layer("trousers", AutoMovieArchetypeTrousers.draft(undefined, {
    density: TWILL.density, waist: waistArcs, waistEase, seat, seatEase,
    crotch: { front: m.crossSeamFront, back: m.crossSeam - m.crossSeamFront },
    crotchEase: { front: 0.01, back: 0.02 }, centre,
    rise: fork, depth: m.waistToSeat, side: m.waistToSeatSide, band: 0.035, left: leg, right: leg, levels: [], darts,
    pockets: { front: true, back: true },
    allowance: { seam: 0.01, waist: 0.035, hem: 0.03 }, segments: 8, spacing: SPACING,
  }), waist, "#3f4f76", 0.126);
  /** A support places a shirt's cut by the point midway between its shoulder tips. */
  function shoulders(above: number): IAutoMovieVector3 {
    return { x: neck.x, y: tip + above, z: waist.z };
  }

  function layers(): IAutoMovieDressing.ILayer[] {
    if (outfit === "hoodie") {
      const cut: Top = top(0.04, 0.06);
      return [layer("hoodie", AutoMovieArchetypeHoodie.draft(undefined, {
        ...cut, kind: "pullover", head: headCircumference / 1000,
        halfNeck: 0.1, frontDrop: 0.145 + rise({ ...cut, halfNeck: 0.1 }),
        pocket: { level: 0.05, height: 0.18, width: 0.28, top: 0.18 },
        strings: { length: 0.2, width: 0.01 }, hoodUp: false,
      }), shoulders(0.01), "#adb5bc", 0.126)];
    }
    // The chest and the shoulders take up some of a length that is measured upright, so
    // these hems hang below the widest part of the seat. As in FreeSewing's shirt with its
    // default options, the sides take three quarters of what the eased chest has over the
    // eased waist, 15% each. The rest goes there into darts and stays here as ease. It also
    // gives 2% of ease in the collar and 15% over the hips, here at least as much as the
    // trousers below have over the seat.
    const wide: Top = top(0.15 * m.chest / 4, 0.08, SHIRTING, 0.02);
    // Its neckline is as long as the neck with the collar's ease, and as deep as that takes, less
    // than half its width.
    const shirt: Top & { frontDrop: { neckline: number } } = {
      ...wide,
      halfNeck: 1.02 * m.neck / 4.8,
      frontDrop: { neckline: 1.02 * m.neck },
      hipEase: halves(Math.max(1.15 * m.hips, (1 + SEAT_EASE) * m.seat) - m.seat),
      levels: [{
        drop: tip - wide.depth - waist.y, arcs: halves(m.waist),
        ease: halves(1.15 * m.chest - 0.75 * 1.15 * (m.chest - m.waist) - m.waist),
      }],
    };
    const worn: IAutoMovieDressing.ILayer = layer("shirt", AutoMovieArchetypeShirt.draft(undefined, {
      ...shirt, left: { ...shirt.left, rolled: 0.1 }, stations: buttons({ ...shirt, frontDrop: shirt.halfNeck }, 6),
      // Four rows of cloth across the band let it bend round the neck and its leaf over it.
      collar: { standHeight: 0.03, leafWidth: 0.045, spacing: 0.0075 }, breastPocket: true,
    }), shoulders(0.005), "#e9eef5", 0.126, SHIRTING);
    if (outfit === "shirt") return [worn];
    const coat: Top = top(0.055, 0.25);
    // The lapels open the front almost down to the armhole.
    const frontDrop: number = coat.depth - 0.03 + rise(coat);
    return [
      worn,
      layer("coat", AutoMovieArchetypeCoat.draft(undefined, {
        ...coat, kind: "trench", stations: buttons({ ...coat, frontDrop }, 4), frontDrop,
        // The collar meets the lapels where the neckline would lie without them.
        collar: { width: 0.08, standHeight: 0.03, gorge: coat.halfNeck, lapel: 0.08, notch: 0.03 },
        pocket: { level: 0.25, centre: 0.12, width: 0.13, depth: 0.16 },
        belt: { level: coat.torso - (tip - waist.y) - 0.02, width: 0.04, girth: m.waist + 0.3 },
      }), shoulders(0.012), "#cbb899", 0.126),
    ];
  }
  return {
    type: "dressing", id: outfit, wearer, layers: [trousers, ...layers()],
    coverage: {
      regions: AutoMovieArchetypeUnderwear.COVERAGE.regions.map(
        (region: IAutoMovieGarmentCoverage.IRegion): IAutoMovieGarmentCoverage.IRegion => ({
          ...region,
          by: region.name === "pelvis" ? ["trousers"] : [outfit === "hoodie" ? "hoodie" : "shirt"],
        }),
      ),
      // Retain the separation needed at picture depth and allow a woven shirt to hang loose.
      standoff: { minimum: AutoMovieArchetypeUnderwear.COVERAGE.standoff.minimum, maximum: 0.04 },
    },
  };
}

/**
 * Quarters of a girth, even or with a back that is measured on its own, as FreeSewing's titan
 * is cut.
 */
function halves(girth: number, back: number = girth / 2): AutoMovieArchetypeTrousers.IQuarters {
  const front: number = (girth - back) / 2;
  return { frontLeft: front, frontRight: front, backLeft: back / 2, backRight: back / 2 };
}

/** Half the width of a neckline that lies on the neck's sides, metres. */
const HALF_NECK: number = 0.075;

/**
 * What trousers have over the waist, as a share of it.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): how its trouser block
 *   divides a girth
 */
const WAIST_EASE: number = 0.02;

/** What trousers have over the seat, as a share of it. An estimate for trousers that hang from there. */
const SEAT_EASE: number = 0.06;

/** What the seam down the back of trousers takes up at the waist, metres. */
const CENTRE_BACK: number = 0.03;

/** Widest step between neighbouring vertices of the cloth, metres. */
const SPACING: number = 0.015;

/**
 * Cotton trouser twill, bending as the mean of warp and weft that table 2 measured. The
 * conversions of that bending in tables 2 and 4 are ten times smaller than it.
 *
 * @reference doi 10.3390/polym17152013, tables 1, 2 and 4.
 */
const TWILL: IAutoMovieGarmentFabric = {
  id: "cotton-elastane-twill",
  density: 0.22658, thickness: 0.00052, warp: 691.472, weft: 425.985, shear: 89.21, bending: 2.245e-5, damping: 0,
  // ESTIMATE: retain the dimensionless contact coefficient used by the solver.
  friction: 0.5,
};

/**
 * Plain woven cotton of a shirt's weight. Its yarns' stiffness is the force of 98.07 N/m that
 * stretched it by 0.93 and 5.6%, and its bending the mean of both. The study states no
 * thickness: this is one warp yarn of 32 tex on one weft yarn of 38 tex, each packed to 0.6 of
 * cotton's 1520 kg/m³.
 *
 * @reference doi 10.3390/ma14185124, table 4.
 */
const SHIRTING: IAutoMovieGarmentFabric = {
  id: "cotton-plain-weave",
  density: 0.15494, thickness: 0.00044, warp: 10545, weft: 1751, shear: 189.23, bending: 1.327e-5, damping: 0,
  // ESTIMATE: retain the dimensionless contact coefficient used by the solver.
  friction: 0.5,
};
