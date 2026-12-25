import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanShoulderWidth } from "./readHumanShoulderWidth";

type Measure = Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">;

/**
 * Take the measures of a person on the finished skin, each where its definition in
 * `IAutoMovieHumanBodyAnatomy` puts it.
 *
 * @param input Skin in metres forward, up and left, joints in millimetres left, up and
 *   forward, and the stated measures, of which only heights, the length of the forearm and
 *   the breadth over the acromia are read, to find a level or a landmark.
 * @returns Millimetres, or the reason why the skin does not show a measure.
 */
export function readHumanSkinMeasures(input: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly stated: IAutoMovieHumanBodyMeasures;
}): Readonly<Record<Measure, number | string>> {
  const { indices, stated } = input;
  const positions: Float64Array = new Float64Array(input.positions.length);
  for (let i: number = 0; i < positions.length; i += 3) {
    positions[i] = -1000 * input.positions[i + 2]!;
    positions[i + 1] = 1000 * input.positions[i + 1]!;
    positions[i + 2] = 1000 * input.positions[i]!;
  }
  const cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[] =
    prepareHumanSkinContours({ positions, indices });
  const at = (name: string): IAutoMovieVector3 => {
    const [x, y, z]: AutoMovieVector3Tuple = input.joints[name]!;
    return { x, y, z };
  };
  const mix = (a: IAutoMovieVector3, b: IAutoMovieVector3, share: number): IAutoMovieVector3 =>
    V.add(a, V.scale(V.subtract(b, a), share));

  /** Tape round the skin nearest to a point, across a way. */
  function tape(point: IAutoMovieVector3, normal: IAutoMovieVector3): ISection {
    const up: IAutoMovieVector3 = V.normalize(normal);
    // A level cut keeps left and front as its axes.
    const front: IAutoMovieVector3 = V.normalize(V.cross(V.cross(up, Math.abs(up.z) > 0.9 ? UP : FRONT), up));
    const found: ReturnType<typeof findHumanSkinTape> =
      findHumanSkinTape(cut(point, up), point, { left: V.cross(up, front), front, up });
    if (found === null) throw new Error(`No skin at ${JSON.stringify(point)}.`);
    return { girth: found.girth, hull: found.hull, points: found.contour.points, chords: found.contour.chords };
  }
  /** Tape round a bone at a share of it. */
  const round = (from: string, to: string, share: number): ISection =>
    tape(mix(at(from), at(to), share), V.subtract(at(to), at(from)));

  const [hips, neck, knee, ankle]: IAutoMovieVector3[] = ["hips", "neck", "leftLowerLeg", "leftFoot"].map(at);
  const trunk = (height: number): ISection =>
    tape(mix(hips!, neck!, (height - hips!.y) / (neck!.y - hips!.y)), UP);
  const leg = (height: number): ISection => height > knee!.y
    ? tape(mix(knee!, at("leftUpperLeg"), (height - knee!.y) / (at("leftUpperLeg").y - knee!.y)), UP)
    : tape(mix(ankle!, knee!, (height - ankle!.y) / (knee!.y - ankle!.y)), UP);

  const spine: IAutoMovieVector3 = at("spine");
  const bust: number = best(spine.y, at("leftUpperArm").y, (y) => reach(trunk(y), "z", 1));
  const waist: number = best(mix(hips!, spine, 0.5).y, bust, (y) => -trunk(y).girth);
  // At the hip the tape goes round the trunk or round both thighs.
  const hipAt = (y: number): ISection => {
    const parts: ISection[] = [leg(y), trunk(y)];
    const points: IAutoMovieVector3[] = parts.flatMap((part) => part.points.flatMap((p) => [p, { ...p, x: -p.x }]));
    const seen: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(
      [{ points, chords: [], faces: [] }], { x: 0, y, z: hips!.z }, { left: LEFT, front: FRONT, up: UP });
    return { girth: seen!.girth, hull: seen!.hull, points };
  };
  const seat: number = best(stated.glutealFurrowHeight, spine.y, (y) => reach(hipAt(y), "z", -1));
  // The calf belly lies strictly below the infrapatellar narrowing below the knee (ANSUR II #22).
  const subKnee: number = best(mix(ankle!, knee!, 0.7).y, knee!.y, (y) => -leg(y).girth);
  const calf: number = best(ankle!.y, subKnee, (y) => leg(y).girth);

  /** The line that the middle plane cuts into the skin, as its chords. */
  const median: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[] =
    cut({ x: 0, y: hips!.y, z: 0 }, LEFT).flatMap(({ points, chords }) => chords.map(([a, b]) => [points[a]!, points[b]!] as const));
  /** The median skin at a height, on the front or on the back. */
  function medianAt(height: number, side: 1 | -1): IAutoMovieVector3 {
    const crossed: IAutoMovieVector3[] = median.filter(([a, b]) => (a.y < height) !== (b.y < height))
      .map(([a, b]) => mix(a, b, (height - a.y) / (b.y - a.y)));
    return crossed.reduce((far, one) => side * one.z > side * far.z ? one : far);
  }
  /** Length of the median skin of the back between two heights. */
  const back = (low: number, high: number): number => median.reduce((sum, [a, b]) => {
    const middle: IAutoMovieVector3 = mix(a, b, 0.5);
    const inside: number = mix(hips!, neck!, (middle.y - hips!.y) / (neck!.y - hips!.y)).z;
    return middle.y > low && middle.y < high && middle.z < inside ? sum + V.length(V.subtract(b, a)) : sum;
  }, 0);

  const neckBack: IAutoMovieVector3 = medianAt(stated.cervicaleHeight, -1);
  const neckFront: IAutoMovieVector3 = medianAt(stated.suprasternaleHeight, 1);
  /** Tape between the skin straight over both acromia, over the back neck point. */
  const shoulders = (): number => readHumanShoulderWidth({
    positions: input.positions,
    indices,
    joints: input.joints,
    stated,
    cut,
    neckBack,
  });
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let i: number = 1; i < positions.length; i += 3)
    [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
  const crotch: number = Math.min(...median.map(([a]) => a.y).filter((y) => y > knee!.y));
  // Thigh girth is taken on one separated thigh strictly below the crotch (ANSUR II #88).
  const thighMid: number = mix(knee!, at("leftUpperLeg"), 0.5).y;
  const thighTop: number = Math.max(thighMid, Math.min(stated.glutealFurrowHeight, crotch - 1));
  const thigh: number = best(thighMid, thighTop, (y) => leg(y).girth);
  const forearm: number = best(0.05, 0.5, (share) => round("leftLowerArm", "leftHand", share).girth);
  const wrist: ISection = round("leftLowerArm", "leftHand", best(0.85, 1, (share) => -round("leftLowerArm", "leftHand", share).girth));
  // Elbow girth lies in the bisector plane of upper arm and forearm (ANSUR II #43).
  const elbowBisector: IAutoMovieVector3 = V.normalize(V.add(
    V.normalize(V.subtract(at("leftLowerArm"), at("leftUpperArm"))),
    V.normalize(V.subtract(at("leftHand"), at("leftLowerArm"))),
  ));
  // Hand girth runs obliquely across the metacarpal heads just proximal to the webs (ANSUR II #55).
  const handKnuckles: IAutoMovieVector3 = V.subtract(at("leftIndexProximal"), at("leftLittleProximal"));
  const handBack: IAutoMovieVector3 = V.cross(handKnuckles, V.subtract(at("leftMiddleProximal"), at("leftHand")));
  const handNormal: IAutoMovieVector3 = V.normalize(V.cross(handBack, handKnuckles));
  const handCenter: IAutoMovieVector3 = mix(at("leftHand"), at("leftMiddleProximal"), 0.874);
  // A fifth of the way from radiale to stylion. Both lie on the bone from the elbow to the wrist.
  const calliper: ISection = round("leftLowerArm", "leftHand", 1 - (0.8 * stated.forearmLength + HUMAN_ARM_BONES_STYLION_WRIST) /
    V.length(V.subtract(at("leftHand"), at("leftLowerArm"))));
  const armpit: IAutoMovieVector3 = [at("leftUpperArm"), at("leftLowerArm")].reduce((a, b) =>
    mix(a, b, (stated.axillaHeight - a.y) / (b.y - a.y)));
  const mtpHeads: readonly IAutoMovieVector3[] =
    ["leftHalluxProximal", "leftToe2Proximal", "leftToe3Proximal", "leftToe4Proximal", "leftToe5Proximal"].map(at);
  const ballJoint: IAutoMovieVector3 = input.joints.leftToes ? at("leftToes") : {
    x: mtpHeads.reduce((sum, p) => sum + p.x, 0) / mtpHeads.length,
    y: mtpHeads.reduce((sum, p) => sum + p.y, 0) / mtpHeads.length,
    z: mtpHeads.reduce((sum, p) => sum + p.z, 0) / mtpHeads.length,
  };
  const foot: IAutoMovieVector3 = V.subtract({ ...ballJoint, y: 0 }, { ...ankle!, y: 0 });
  const footUnit: IAutoMovieVector3 = V.normalize(foot);
  // Ball-of-foot girth runs obliquely across the 1st and 5th metatarsal heads (ANSUR II #7).
  const ballLine: IAutoMovieVector3 = V.subtract({ ...at("leftHalluxProximal"), y: 0 }, { ...at("leftToe5Proximal"), y: 0 });
  const ballNormal: IAutoMovieVector3 = V.normalize(V.cross(UP, ballLine));
  // Heel breadth is the horizontal breadth of the posterior heel below the ankle (ANSUR II #60).
  const heelSlice: ISection = tape({ x: ankle!.x, y: low + ankle!.y / 3, z: ankle!.z }, UP);
  const heelBack: readonly IAutoMovieVector3[] = heelSlice.points.filter((p) => V.dot(V.subtract(p, ankle!), footUnit) <= 0);
  const heelSection: ISection = heelBack.length > 1 ? { ...heelSlice, points: heelBack } : heelSlice;

  const NO_BONE: string = "Firm pressure on the bone takes it, and the skin covers the bone.";
  const NO_MARK: string = "It ends at a landmark that leaves no mark on the skin.";
  const RAISED: string = "It is taken with hanging arms, and the skin is laid with raised ones.";
  const ANGLE: string = "It is an angle or a share and no length.";
  return {
    stature: high - low,
    chestCircumference: trunk(bust).girth,
    chestBreadth: span(trunk(bust), "x"),
    chestDepth: span(trunk(bust), "z"),
    bustPointWidth: readHumanBustPointWidth(trunk(bust), stated.sex, NO_MARK),
    underbustCircumference: "The fold under the breast is no edge of the mesh.",
    waistCircumference: trunk(waist).girth,
    waistHeight: waist - low,
    waistBreadth: span(trunk(waist), "x"),
    waistDepth: span(trunk(waist), "z"),
    highHipCircumference: hipAt((waist + seat) / 2).girth,
    hipCircumference: hipAt(seat).girth,
    hipBreadth: span(hipAt(best(stated.glutealFurrowHeight, spine.y, (y) => span(hipAt(y), "x"))), "x"),
    buttockDepth: span(hipAt(seat), "z"),
    neckCircumference: round("neck", "atlas", best(0, 1, (share) => -round("neck", "atlas", share).girth)).girth,
    neckBaseCircumference: tape(mix(neckBack, neckFront, 0.5), V.cross(V.subtract(neckFront, neckBack), LEFT)).girth,
    backNeckToWaist: back(waist, stated.cervicaleHeight),
    acrossBackShoulderWidth: shoulders(),
    sideNeckToBustPoint: NO_MARK,
    upperArmLength: NO_BONE,
    forearmLength: NO_BONE,
    upperArmCircumference: round("leftUpperArm", "leftLowerArm", 0.5).girth,
    axillaryArmCircumference: tape(armpit, V.subtract(at("leftLowerArm"), at("leftUpperArm"))).girth,
    elbowCircumference: tape(at("leftLowerArm"), elbowBisector).girth,
    forearmCircumference: round("leftLowerArm", "leftHand", forearm).girth,
    forearmBreadth: calipers(calliper)[1],
    forearmDepth: calipers(calliper)[0],
    wristCircumference: wrist.girth,
    wristSkinBreadth: calipers(wrist)[1],
    wristDepth: calipers(wrist)[0],
    handCircumference: tape(handCenter, handNormal).girth,
    thumbBreadth: calipers(round("leftThumbProximal", "leftThumbDistal", 1))[1],
    inseam: crotch - ankle!.y,
    thighCircumference: leg(thigh).girth,
    lowerThighCircumference: NO_MARK,
    kneeCircumference: leg(low + stated.midpatellaHeight).girth,
    calfCircumference: leg(calf).girth,
    calfHeight: calf - low,
    ankleCircumference: leg(best(ankle!.y, mix(ankle!, knee!, 0.5).y, (y) => -leg(y).girth)).girth,
    bimalleolarBreadth: calipers(leg(ankle!.y))[0],
    heelBreadth: span(heelSection, "x"),
    ballOfFootCircumference: tape(ballJoint, ballNormal).girth,
    ballOfFootLength: NO_BONE,
    heelAnkleCircumference: NO_MARK,
    instepLength: NO_MARK,
    biacromialBreadth: NO_BONE,
    bideltoidBreadth: RAISED,
    bicristalBreadth: NO_BONE,
    elbowBreadth: NO_BONE,
    wristBreadth: NO_BONE,
    kneeBreadth: NO_BONE,
    acromialHeight: NO_BONE,
    cervicaleHeight: NO_MARK,
    sideNeckPointHeight: NO_MARK,
    suprasternaleHeight: NO_MARK,
    axillaHeight: RAISED,
    glutealFurrowHeight: "The fold under the buttock is no edge of the mesh.",
    midpatellaHeight: NO_BONE,
    crotchLength: NO_MARK,
    posteriorCrotchLength: NO_MARK,
    kyphoticAngle: ANGLE,
    lordoticAngle: ANGLE,
    craniovertebralAngle: ANGLE,
    hipForward: NO_BONE,
    cervicaleForward: NO_MARK,
    bodyFatPercentage: ANGLE,
  };
}

/** One tape round the skin, in millimetres. */
interface ISection {
  readonly girth: number;
  /** The taut tape in its own plane. */
  readonly hull: readonly IAutoMovieVector2[];
  readonly points: readonly IAutoMovieVector3[];
  readonly chords?: readonly (readonly [number, number])[];
}

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** The place between two ends where a value is greatest. */
function best(from: number, to: number, value: (at: number) => number): number {
  let [place, most]: [number, number] = [from, -Infinity];
  for (let i: number = 0; i <= STEPS; ++i) {
    const at: number = from + (to - from) * i / STEPS;
    const now: number = value(at);
    if (now > most) [place, most] = [at, now];
  }
  return place;
}

/** A greatest value lies flat, so a place half a step beside it has nearly the same one. */
const STEPS: number = 48;

/** How far a section reaches along an axis, forward or backward. */
function reach(section: ISection, axis: "x" | "z", side: 1 | -1): number {
  return section.points.reduce((most, point) => Math.max(most, side * point[axis]), -Infinity);
}

/** Extent of a section along an axis. */
function span(section: ISection, axis: "x" | "z"): number {
  return reach(section, axis, 1) + reach(section, axis, -1);
}

/** The least and the greatest width of a section between two parallel jaws. */
function calipers({ hull }: ISection): readonly [least: number, greatest: number] {
  let [least, greatest]: [number, number] = [Infinity, 0];
  for (let degrees: number = 0; degrees < 180; ++degrees) {
    const angle: number = degrees * Math.PI / 180;
    const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
    const along: number[] = hull.map(({ x, y }) => c * x + s * y);
    const width: number = Math.max(...along) - Math.min(...along);
    [least, greatest] = [Math.min(least, width), Math.max(greatest, width)];
  }
  return [least, greatest];
}

/**
 * Straight breadth between the left and right breast mound apices on the bust
 * cross-section, mm, or `noMark` where the skin carries no breast mound on both
 * sides (male chests and flat female chests without bilateral radial prominence).
 *
 * The breast mound projects radially from the ribcage ellipse, so Cartesian
 * `max(z)` shifts medially toward the sternum on curved chests. Fitting the
 * anterior ribcage ellipse from the lateral breadth (`x` axis) and midline
 * sternum (`x = 0`, intersected against straddling contour edges when present)
 * and taking the parabolically refined radial excess peak on each signed side
 * independently recovers the anatomical bust-point separation directly from the
 * skin contour.
 */
export function readHumanBustPointWidth(
  section: Pick<ISection, "points" | "chords">,
  sex: IAutoMovieHumanBodyMeasures["sex"],
  noMark: string,
): number | string {
  if (sex !== "female" || section.points.length < 4) return noMark;
  let [zMin, zMax]: [number, number] = [Infinity, -Infinity];
  for (const p of section.points) {
    if (p.z < zMin) zMin = p.z;
    if (p.z > zMax) zMax = p.z;
  }
  const zMid: number = (zMin + zMax) / 2;
  const anterior: readonly IAutoMovieVector3[] = section.points.filter((p) => p.z > zMid);
  if (anterior.length < 4) return noMark;

  // Prefer intersecting the anterior midline (x = 0) against straddling section edges.
  let sternumZ: number | null = null;
  if (section.chords && section.chords.length > 0) {
    for (const [ia, ib] of section.chords) {
      const a: IAutoMovieVector3 | undefined = section.points[ia];
      const b: IAutoMovieVector3 | undefined = section.points[ib];
      if (!a || !b) continue;
      if ((a.x <= 0 && b.x >= 0) || (a.x >= 0 && b.x <= 0)) {
        const dx: number = b.x - a.x;
        const zCross: number = Math.abs(dx) > 1e-12
          ? a.z + ((0 - a.x) / dx) * (b.z - a.z)
          : Math.max(a.z, b.z);
        if (zCross > zMid && (sternumZ === null || zCross > sternumZ)) sternumZ = zCross;
      }
    }
  }
  if (sternumZ === null) {
    // Fall back to interpolating between the closest anterior points straddling x = 0, else nearest point.
    let bestNeg: IAutoMovieVector3 | null = null;
    let bestPos: IAutoMovieVector3 | null = null;
    for (const p of anterior) {
      if (p.x <= 0 && (bestNeg === null || p.x > bestNeg.x)) bestNeg = p;
      if (p.x >= 0 && (bestPos === null || p.x < bestPos.x)) bestPos = p;
    }
    if (bestNeg !== null && bestPos !== null && bestPos.x - bestNeg.x > 1e-12) {
      sternumZ = bestNeg.z + ((0 - bestNeg.x) / (bestPos.x - bestNeg.x)) * (bestPos.z - bestNeg.z);
    } else {
      const sternum: IAutoMovieVector3 = anterior.reduce((best, p) =>
        (Math.abs(p.x) < Math.abs(best.x) ? p : best));
      sternumZ = sternum.z;
    }
  }
  const z0: number = (zMin + sternumZ) / 2;

  const sideApexX = (side: 1 | -1): number | null => {
    const quadrant: readonly { readonly deg: number; readonly r: number }[] = section.points
      .filter((p) => side * p.x >= -1e-6 && p.z >= z0 - 1e-6)
      .map((p) => {
        const sx: number = Math.max(0, side * p.x);
        return {
          deg: AutoMovieGeometryMath.atan2(p.z - z0, sx) * 180 / Math.PI,
          r: AutoMovieGeometryMath.hypot(sx, p.z - z0),
        };
      })
      .sort((a, b) => a.deg - b.deg);
    if (quadrant.length < 4) return null;
    const radiusAt = (deg: number): number => {
      const next: number = quadrant.findIndex((p) => p.deg >= deg);
      if (next < 0) return quadrant[quadrant.length - 1]!.r;
      if (next === 0) return quadrant[0]!.r;
      const prev: { readonly deg: number; readonly r: number } = quadrant[next - 1]!;
      const curr: { readonly deg: number; readonly r: number } = quadrant[next]!;
      const span: number = curr.deg - prev.deg;
      const share: number = span > 0 ? (deg - prev.deg) / span : 0;
      return prev.r + share * (curr.r - prev.r);
    };
    const aFront: number = radiusAt(0);
    const bFront: number = sternumZ - z0 > 0 && section.chords && section.chords.length > 0
      ? sternumZ - z0
      : radiusAt(90);
    if (!(aFront > 0) || !(bFront > 0)) return null;
    const excess: number[] = [];
    for (let deg: number = 0; deg <= 90; ++deg) {
      const rad: number = deg * Math.PI / 180;
      const base: number = 1 / AutoMovieGeometryMath.hypot(
        AutoMovieGeometryMath.cos(rad) / aFront,
        AutoMovieGeometryMath.sin(rad) / bFront,
      );
      excess.push(radiusAt(deg) - base);
    }
    let bestDeg: number = 15;
    for (let deg: number = 16; deg <= 78; ++deg)
      if (excess[deg]! > excess[bestDeg]!) bestDeg = deg;
    if (excess[bestDeg]! < 2) return null;
    const leftVal: number = excess[bestDeg - 1]!;
    const midVal: number = excess[bestDeg]!;
    const rightVal: number = excess[bestDeg + 1]!;
    const denom: number = leftVal - 2 * midVal + rightVal;
    const shift: number = denom < -1e-9 ? Math.max(-0.5, Math.min(0.5, 0.5 * (leftVal - rightVal) / denom)) : 0;
    const peakDeg: number = bestDeg + shift;
    return side * radiusAt(peakDeg) * AutoMovieGeometryMath.cos(peakDeg * Math.PI / 180);
  };

  const leftApex: number | null = sideApexX(1);
  const rightApex: number | null = sideApexX(-1);
  if (leftApex === null || rightApex === null) return noMark;
  return leftApex - rightApex;
}
