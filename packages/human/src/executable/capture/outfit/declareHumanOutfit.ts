import {
  AutoMovieArchetypeCoat,
  AutoMovieArchetypeHoodie,
  AutoMovieArchetypeShirt,
  AutoMovieArchetypeTrousers,
} from "@automovie/archetypes";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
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
 */
export function declareHumanOutfit(
  wearer: IAutoMovieDressingSurface,
  { waist, measures: m }: AutoMovieHumanGarmentWearer.IMeasurement,
  { upperArmCircumference, handCircumference, kneeCircumference }: IAutoMovieHumanBodyAnatomy,
  outfit: HumanOutfit,
): IAutoMovieDressing {
  const joint = (name: keyof typeof wearer.joints): IAutoMovieVector3 => {
    const found: IAutoMovieVector3 | undefined = wearer.joints[name];
    if (!found) throw new Error(`An outfit needs the joint ${name}.`);
    return found;
  };
  if (upperArmCircumference === undefined || handCircumference === undefined || kneeCircumference === undefined)
    throw new Error("An outfit needs the girths of the arm, the hand and the knee.");
  const [arm, elbow, hand, neck] = [joint("leftUpperArm"), joint("leftLowerArm"), joint("leftHand"), joint("neck")];
  const shoulder: number = m.shoulderToShoulder / 2;
  // The tips lie below the side neck points by the measured slope.
  const tip: number = waist.y + m.hpsToWaistBack -
    Math.tan(m.shoulderSlope * Math.PI / 180) * (shoulder - HALF_NECK);
  const armpit: number = tip - waist.y - m.waistToArmpit;
  const fork: number = m.waistToUpperLeg * 1.02;

  /** What a shirt, a coat and a hoodie share, each wider and longer than the one below. */
  const top = (ease: number, length: number, fabric: IAutoMovieGarmentFabric = TWILL, collar: number = 0.05): Omit<AutoMovieArchetypeShirt.IParams, "stations" | "frontDrop"> => {
    // FreeSewing's brian (MIT), `designs/brian/src/base.mjs` 26-27 and 76-84: the width of a
    // neckline and its depth behind from the girth of the neck, by default with 5% of ease.
    const halfNeck: number = m.neck * (1 + collar) / 4.8;
    // A slim armpit alone gives an armhole shorter than its sleeve is wide, whose cap
    // would have no height. An estimated share of the arm's girth keeps it deep enough.
    const depth: number = Math.max(armpit, 0.6 * upperArmCircumference / 1000) + ease / 2;
    const torso: number = tip - waist.y + m.waistToSeat + length;
    // The skin rests with its elbows bent. A straight sleeve toward the middle of the
    // forearm has the elbow as far behind it as the wrist before it. It runs beside the
    // line from the arm's own joint, so its outer seam stays on top of the arm.
    const aim: IAutoMovieVector3 = { x: (elbow.x + hand.x) / 2, y: (elbow.y + hand.y) / 2, z: (elbow.z + hand.z) / 2 };
    return {
      left: {
        shoulder: shoulder + ease / 4, arm: upperArmCircumference / 1000, ease: 0.04 + ease,
        length: distance(arm, elbow) + distance(elbow, hand) + 0.02, cuff: handCircumference / 1000 + 0.03 + ease / 2,
        passage: handCircumference / 1000,
        lowered: Math.atan2(arm.y - aim.y, arm.z - aim.z) * 180 / Math.PI,
        forward: Math.asin((aim.x - arm.x) / distance(arm, aim)) * 180 / Math.PI,
        // The cuff starts apart from its sleeve, and clear of the thumb and the fingers.
        reach: distance(arm, hand) - 0.05,
      },
      chest: quarters(m.chest / 4), chestEase: quarters(ease),
      hip: quarters(m.seat / 4), hipEase: quarters(ease),
      // Without darts a narrower waist would put all of its flare into the side seams. As in
      // GarmentCode (MIT), `assets/garment_programs/tee.py`, the sides run straight to the hem.
      levels: [],
      allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
      density: fabric.density, torso, depth, slope: m.shoulderSlope,
      halfNeck: halfNeck + ease / 4, backDrop: 0.05 * m.neck,
      placket: 0.015, band: 0.05, segments: 8, spacing: SPACING,
    };
  };
  /** How far the sides of a garment's neck lie above the tips of its shoulders. */
  const rise = (cut: Pick<AutoMovieArchetypeShirt.IParams, "left" | "halfNeck">): number =>
    Math.tan(m.shoulderSlope * Math.PI / 180) * (cut.left.shoulder - cut.halfNeck);
  /**
   * Buttons from above the hem to below the neck. One stands level with the bust, where the
   * front pulls the most, and the others at equal steps below and above it.
   */
  const buttons = (cut: Pick<AutoMovieArchetypeShirt.IParams, "left" | "halfNeck" | "torso"> & { frontDrop: number }, count: number): number[] => {
    const neck: number = cut.torso + rise(cut);
    const [low, high, bust]: [number, number, number] = [0.1, neck - cut.frontDrop - 0.015, neck - m.hpsToBust];
    // A front that ends below the bust has nothing to hold there.
    if (bust <= low || bust >= high) return Array.from({ length: count }, (_, i) => low + (high - low) * i / (count - 1));
    const below: number = Math.max(1, Math.min(count - 2, Math.round((count - 1) * (bust - low) / (high - low))));
    return Array.from({ length: count }, (_, i) => i <= below
      ? low + (bust - low) * i / below : bust + (high - bust) * (i - below) / (count - 1 - below));
  };

  const layer = (
    id: string,
    garment: IAutoMovieGarmentDeclaration,
    at: IAutoMovieVector3,
    color: IAutoMovieDressing.ILayer["color"],
    stretch: number,
    fabric: IAutoMovieGarmentFabric = TWILL,
  ): IAutoMovieDressing.ILayer => ({
    id, location: LOCATION, fabric, clearance: 0.001, stretch, at, color, garment,
    ...(garment.closures?.length ? { fastened: garment.closures.map((closure) => closure.id) } : {}),
  });
  const leg: AutoMovieArchetypeTrousers.ILeg = {
    thigh: m.upperLeg, ease: 0.08, knee: waist.y - fork - joint("leftLowerLeg").y,
    // Straight legs. With a knee as close as the thigh the pieces flare from there to the seat
    // by twice the slope of the body, and the side seam is up to 5% too long to lie on it.
    kneeGirth: kneeCircumference / 1000 + 0.08, hem: 0.4, passage: 0.34,
    inseam: waist.y - fork - joint("leftFoot").y,
  };
  // FreeSewing's penelope (MIT), `designs/penelope/src/utils.mjs` 1-27 and `shape.mjs` 8-60 and
  // 164: the size of the darts from the eased seat and waist, where they stand and how deep they
  // go. The back's centre seam takes up its own share first.
  const [eased, over]: [number, number] = [1.01 * m.waist, 1.01 * (m.seat - m.waist)];
  const intake = {
    front: 0.006888 * eased + Math.max(0, Math.min(over, 0.344 * eased) - 0.2 * eased) / 4,
    back: 0.006888 * eased + (over - 0.114 * eased) * (4 / 5) / 4 - CENTRE_BACK,
  };
  const darts: AutoMovieArchetypeTrousers.IDart[] = (["Left", "Right"] as const).flatMap((side) => [
    { quarter: `front${side}` as const, centre: 1.01 * m.seat / 4 / 2.4, intake: intake.front, depth: 0.45 * m.waistToSeat },
    { quarter: `back${side}` as const, centre: 1.01 * m.seat / 4 / 2.4, intake: intake.back, depth: 0.5 * m.waistToSeat },
  ]);
  const trousers: IAutoMovieDressing.ILayer = layer("trousers", AutoMovieArchetypeTrousers.draft(LOCATION, {
    density: TWILL.density, waist: halves(m.waist, m.waistBack), waistEase: quarters(WAIST_EASE * m.waist / 4),
    seat: halves(m.seat, m.seatBack), seatEase: quarters(SEAT_EASE * m.seat / 4),
    crotch: { front: m.crossSeamFront, back: m.crossSeam - m.crossSeamFront },
    crotchEase: { front: 0.01, back: 0.02 }, centre: { front: 0.01, back: CENTRE_BACK },
    rise: fork, depth: m.waistToSeat, side: m.waistToSeatSide, band: 0.035, left: leg, right: leg, levels: [], darts,
    pockets: { front: true, back: true },
    allowance: { seam: 0.01, waist: 0.035, hem: 0.03 }, segments: 8, spacing: SPACING,
  }), waist, "#3f4f76", 0.126);
  /** A support places a shirt's cut by the point midway between its shoulder tips. */
  const shoulders = (above: number): IAutoMovieVector3 => ({ x: neck.x, y: tip + above, z: waist.z });

  const layers = (): IAutoMovieDressing.ILayer[] => {
    if (outfit === "hoodie") {
      const cut = top(0.04, 0.06);
      return [layer("hoodie", AutoMovieArchetypeHoodie.draft(LOCATION, {
        ...cut, kind: "pullover", head: m.neck + 0.24, halfNeck: 0.1, frontDrop: 0.145 + rise({ ...cut, halfNeck: 0.1 }),
        pocket: { level: 0.05, height: 0.18, width: 0.28, top: 0.18 }, strings: { length: 0.2, width: 0.01 }, hoodUp: false,
      }), shoulders(0.01), "#adb5bc", 0.126)];
    }
    // The chest and the shoulders take up some of a length that is measured upright, so
    // these hems hang below the widest part of the seat.
    // FreeSewing's simon (MIT), `designs/simon/src/shared.mjs` `calculateReduction` with its
    // default options: the sides take three quarters of what the eased chest has over the
    // eased waist, 15% each. The rest goes there into darts and stays here as ease.
    // `options.mjs` 32 and 68 there: 2% of ease in the collar and 15% over the hips, here
    // at least as much as the trousers below have over the seat.
    const wide = top(0.15 * m.chest / 4, 0.08, SHIRTING, 0.02);
    // Its neckline is as long as the neck with the collar's ease, and as deep as that takes, less
    // than half its width.
    const shirt = { ...wide, halfNeck: 1.02 * m.neck / 4.8, frontDrop: { neckline: 1.02 * m.neck }, hipEase: quarters(Math.max(1.15 * m.hips, (1 + SEAT_EASE) * m.seat) / 4 - m.seat / 4), levels: [{
      drop: tip - wide.depth - waist.y, arcs: quarters(m.waist / 4),
      ease: quarters((1.15 * m.chest - 0.75 * 1.15 * (m.chest - m.waist) - m.waist) / 4),
    }] };
    const worn: IAutoMovieDressing.ILayer = layer("shirt", AutoMovieArchetypeShirt.draft(LOCATION, {
      ...shirt, left: { ...shirt.left, rolled: 0.1 }, stations: buttons({ ...shirt, frontDrop: shirt.halfNeck }, 6),
      // Four rows of cloth across the band let it bend round the neck and its leaf over it.
      collar: { standHeight: 0.03, leafWidth: 0.045, spacing: 0.0075 }, breastPocket: true,
    }), shoulders(0.005), "#e9eef5", 0.126, SHIRTING);
    if (outfit === "shirt") return [worn];
    const coat = top(0.055, 0.25);
    // The lapels open the front almost down to the armhole.
    const frontDrop: number = coat.depth - 0.03 + rise(coat);
    return [
      worn,
      layer("coat", AutoMovieArchetypeCoat.draft(LOCATION, {
        ...coat, kind: "trench", stations: buttons({ ...coat, frontDrop }, 4), frontDrop,
        // The collar meets the lapels where the neckline would lie without them.
        collar: { width: 0.08, standHeight: 0.03, gorge: coat.halfNeck, lapel: 0.08, notch: 0.03 },
        pocket: { level: 0.25, centre: 0.12, width: 0.13, depth: 0.16 },
        belt: { level: coat.torso - (tip - waist.y) - 0.02, width: 0.04, girth: m.waist + 0.3 },
      }), shoulders(0.012), "#cbb899", 0.126),
    ];
  };
  return { type: "dressing", id: outfit, location: LOCATION, wearer, layers: [trousers, ...layers()] };
}

function quarters(value: number): AutoMovieArchetypeShirt.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}

/** Quarters of a girth whose back is measured on its own, as FreeSewing's titan is cut. */
function halves(girth: number, back: number): AutoMovieArchetypeTrousers.IQuarters {
  const front: number = (girth - back) / 2;
  return { frontLeft: front, frontRight: front, backLeft: back / 2, backRight: back / 2 };
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/executable/capture/outfit/declareHumanOutfit.ts", line: 1, column: 1,
};

/** Half the width of a neckline that lies on the neck's sides, metres. */
const HALF_NECK: number = 0.075;

/**
 * What trousers have over the waist, as a share of it.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/titan/src/back.mjs` 447.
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
};
