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
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_MEASURE_RANGES } from "../../measure-landmarks/HUMAN_MEASURE_RANGES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import type { IHumanMeasureStance } from "../../measure-landmarks/IHumanMeasureStance";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import { seekHumanMeasure } from "../../measure-landmarks/seekHumanMeasure";
import type { IHumanChinFloor } from "../../profile-loft/face/IHumanChinFloor";
import { squareHumanNeckTape } from "../../profile-loft/limb/squareHumanNeckTape";
import { findHumanBustLevel } from "./findHumanBustLevel";
import { readHumanBustPointWidth } from "./readHumanBustPointWidth";
import { readHumanHipTape } from "./readHumanHipTape";
import { readHumanMalleoli } from "./readHumanMalleoli";
import { readHumanNeckBaseGirth } from "./readHumanNeckBaseGirth";
import { readHumanShoulderWidth } from "./readHumanShoulderWidth";

type Measure = Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">;

/**
 * Take the measures of a person on the finished skin, each where its definition in
 * `IAutoMovieHumanBodyAnatomy` puts it.
 *
 * @param input Skin in metres forward, up and left, joints in millimetres left, up and
 *   forward, and the stated measures, of which only heights, the length of the forearm,
 *   the breadth over the acromia, the way from the neck to the bust point and the width between both bust points
 *   are read, to find a level or a landmark, and the girths of the waist and the ribs, to tell whether the waist has a mark.
 * @returns Millimetres, or the reason why the skin does not show a measure.
 */
export function readHumanSkinMeasures(input: {
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly stated: IAutoMovieHumanBodyMeasures;
  /** Floor under the person's chin, under which the neck is taped. Without it the neck is not read. */
  readonly chin?: Pick<IHumanChinFloor, "way" | "end">;
  /** Identify the trunk and thighs when another body part crosses a hip tape. */
  readonly surface?: {
    readonly coordinates: ArrayLike<number>;
    readonly owners: readonly string[];
  };
  /** Retain the selected section heights and incident owner names for a failed survey. */
  readonly sections?: Map<string, string>;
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

  // The index of each crossed triangle stays with its chord. Read only the
  // final sections, never another cut or a second search for a maximum.
  function record(name: Measure, height: number, faces: readonly number[]): void {
    if (!input.surface || !input.sections) return;
    const { owners, coordinates } = input.surface;
    const { sections } = input;
    const names = new Set<string>();
    for (const face of faces)
      for (let corner = 0; corner < 3; ++corner)
        names.add(owners[coordinates[3 * indices[3 * face + corner]!]!]!);
    const section = `y=${height.toFixed(2)}, ${faces.length} chords, ${[...names].join("+")}`;
    const prior = sections.get(name);
    sections.set(name, prior ? `${prior} / ${section}` : section);
  }
  /** Tape round the skin nearest to a point, across a way. That of a limb leaves out the outlines that reach over the median, as the trunk's does. */
  function tape(point: IAutoMovieVector3, normal: IAutoMovieVector3, name?: Measure, limb: boolean = false): ISection {
    const outlines: IHumanSkinContour[] = cut(point, V.normalize(normal));
    return tapeRound(limb ? outlines.filter(({ points }) => points.every(({ x }) => x > 0)) : outlines, point, normal, name);
  }
  /** Tape round the one of some outlines that is nearest to a point in their plane. */
  function tapeRound(outlines: readonly IHumanSkinContour[], point: IAutoMovieVector3, normal: IAutoMovieVector3, name?: Measure): ISection {
    const up: IAutoMovieVector3 = V.normalize(normal);
    // A level cut keeps left and front as its axes.
    const front: IAutoMovieVector3 = V.normalize(V.cross(V.cross(up, Math.abs(up.z) > 0.9 ? UP : FRONT), up));
    const found: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(outlines, point, { left: V.cross(up, front), front, up });
    if (found === null) throw new Error(`No skin at ${JSON.stringify(point)}.`);
    if (name) record(name, point.y, found.contour.faces);
    return { girth: found.girth, hull: found.hull, points: found.contour.points, chords: found.contour.chords };
  }
  const stance: IHumanMeasureStance = { joints: input.joints };
  const vectorOf = ([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 => ({ x, y, z });
  /** Tape in the plane in which a measure is taken. */
  const tapeIn = ({ point, normal }: IHumanMeasurePlane, name?: Measure, limb?: boolean): ISection => tape(vectorOf(point), vectorOf(normal), name, limb);
  /** Tape round a bone at a share of it. */
  const round = (from: string, to: string, share: number, name?: Measure, limb?: boolean): ISection =>
    tape(mix(at(from), at(to), share), V.subtract(at(to), at(from)), name, limb);

  const [hips, neck, atlas, knee, ankle]: IAutoMovieVector3[] =
    ["hips", "neck", "atlas", "leftLowerLeg", "leftFoot"].map(at);
  const trunk = (height: number, name?: Measure): ISection =>
    tape(mix(hips!, neck!, (height - hips!.y) / (neck!.y - hips!.y)), UP, name);
  const neckAxisAt = (height: number): IAutoMovieVector3 =>
    height >= neck!.y
      ? mix(neck!, atlas!, (height - neck!.y) / (atlas!.y - neck!.y))
      : mix(hips!, neck!, (height - hips!.y) / (neck!.y - hips!.y));
  const leg = (height: number, name?: Measure): ISection => height > knee!.y
    ? tape(mix(knee!, at("leftUpperLeg"), (height - knee!.y) / (at("leftUpperLeg").y - knee!.y)), UP, name)
    : tape(mix(ankle!, knee!, (height - ankle!.y) / (knee!.y - ankle!.y)), UP, name);

  const spine: IAutoMovieVector3 = at("spine");
  const ground: number = positions.reduce((least, one, i) => (i % 3 === 1 && one < least ? one : least), Infinity);
  // The belly of a man can stand before his chest, so the most anterior skin does not tell the bust point. The tape from the neck does.
  const bust: number = findHumanBustLevel({
    cut, stated, neck: neckAxisAt(ground + stated.sideNeckPointHeight), low: spine.y, high: at("leftUpperArm").y,
  });
  // The natural waist lies between the crest of the hip bone and the lowest rib, which stands where the lumbar spine ends.
  // Above it, the ribs of a person with a full belly are narrower than the waist.
  // A trunk whose least girth is at one of these ends has no indentation, and its waist is the middle between both.
  // Whose waist is stated no less than the ribs under the breast, to within what a tape tells, has no clear indentation: the
  // least section lies anywhere up to the ribs. The survey then takes a level between bones, so its tapes are read at the stated height.
  const [crest, rib]: [number, number] = [mix(hips!, spine, 0.5).y, Math.min(at("chest").y, bust)];
  const full: boolean = stated.underbustCircumference - stated.waistCircumference <= Math.max(2, 0.005 * stated.waistCircumference);
  const narrowest: number = full ? ground + stated.waistHeight : best(crest, rib, (y) => -trunk(y).girth);
  const waist: number = Math.min(narrowest - crest, rib - narrowest) < 1e-6 ? (crest + rib) / 2 : narrowest;
  const surface = input.surface && { ...input.surface, indices };
  const hipAt = (y: number, name?: Measure): ISection => {
    const center: IAutoMovieVector3 = { x: 0, y, z: hips!.z };
    const hip: ReturnType<typeof readHumanHipTape> = readHumanHipTape(cut(center, UP), center, surface);
    if (name) for (const part of hip.parts) record(name, y, part.faces);
    return hip;
  };
  const seat: number = best(stated.glutealFurrowHeight, spine.y, (y) => reach(hipAt(y), "z", -1));
  // The calf belly lies strictly below the infrapatellar narrowing below the knee (ANSUR II #22).
  const subKnee: number = best(mix(ankle!, knee!, 0.7).y, knee!.y, (y) => -leg(y).girth);
  const calf: number = best(ankle!.y, subKnee, (y) => leg(y).girth);

  /** The line that the middle plane cuts into the skin, as its chords. */
  const median: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3, number])[] =
    cut({ x: 0, y: hips!.y, z: 0 }, LEFT).flatMap(({ points, chords, faces }) =>
      chords.map(([a, b], i) => [points[a]!, points[b]!, faces[i]!] as const));
  /** The median skin of the back or the front at a height. */
  function medianAt(height: number, way: 1 | -1): IAutoMovieVector3 {
    const crossed: IAutoMovieVector3[] = median.filter(([a, b]) => (a.y < height) !== (b.y < height))
      .map(([a, b]) => mix(a, b, (height - a.y) / (b.y - a.y)));
    return crossed.reduce((far, one) => (way * one.z > way * far.z ? one : far));
  }
  const backAt = (height: number): IAutoMovieVector3 => medianAt(height, -1);
  /**
   * Tape through the throat at a height, square to the neck. Before the parts are joined the trunk dives into the head behind the jaw, so the
   * tape goes round both where both lie round the neck.
   */
  const neckAt = (height: number, name?: Measure): number => {
    const front: IAutoMovieVector3 = medianAt(height, 1);
    return squareHumanNeckTape(([x, y, z]) => {
      const normal: IAutoMovieVector3 = { x, y, z };
      const bone: IAutoMovieVector3 = V.subtract(atlas!, neck!);
      const inside: IAutoMovieVector3 = mix(neck!, atlas!, V.dot(V.subtract(front, neck!), normal) / V.dot(bone, normal));
      const outlines: readonly IHumanSkinContour[] = cut(inside, normal);
      const both: readonly IHumanSkinContour[] = outlines.filter(({ points }) => (["x", "z"] as const).every((axis) =>
        points.some((point) => point[axis] < inside[axis]) && points.some((point) => point[axis] > inside[axis])));
      return tapeRound(both.length < 2 ? outlines : [{
        points: both.flatMap(({ points }) => points), chords: [], faces: both.flatMap(({ faces }) => faces),
      }], inside, normal, name).girth;
    });
  };
  /** Length of the median skin of the back between two heights. */
  const back = (low: number, high: number): number => {
    const faces: number[] = [];
    const length: number = median.reduce((sum, [a, b, face]) => {
      const middle: IAutoMovieVector3 = mix(a, b, 0.5);
      const inside: number = mix(hips!, neck!, (middle.y - hips!.y) / (neck!.y - hips!.y)).z;
      if (middle.y > low && middle.y < high && middle.z < inside) {
        if (input.sections) faces.push(face);
        return sum + V.length(V.subtract(b, a));
      }
      return sum;
    }, 0);
    record("backNeckToWaist", low, faces);
    return length;
  };

  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let i: number = 1; i < positions.length; i += 3)
    [low, high] = [Math.min(low, positions[i]!), Math.max(high, positions[i]!)];
  /** Suprasternale and the throat half way up to a height. */
  const throat = (end: number): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] => {
    const notch: number = low + stated.suprasternaleHeight;
    const [first, second]: AutoMovieVector3Tuple[] = [notch, (notch + end) / 2].map((height) => [0, height, medianAt(height, 1).z]);
    return [first!, second!];
  };
  const neckBack: IAutoMovieVector3 = backAt(low + stated.cervicaleHeight);
  /** Tape between the skin straight over both acromia, over the back neck point. */
  const shoulders = (): number => readHumanShoulderWidth({
    positions: input.positions,
    indices,
    joints: input.joints,
    stated,
    cut,
    neckBack,
  });
  const crotch: number = Math.min(...median.map(([a]) => a.y).filter((y) => y > knee!.y));
  if (input.sections) {
    record("inseam", crotch, median.filter(([a]) => a.y === crotch).map(([, , face]) => face));
    input.sections.set("neckBaseCircumference",
      `back y=${neckBack.y.toFixed(2)}, side y=${(low + stated.sideNeckPointHeight).toFixed(2)}`);
  }
  // Thigh girth is taken on one separated thigh strictly below the crotch (ANSUR II #88).
  const thighMid: number = mix(knee!, at("leftUpperLeg"), 0.5).y;
  const thighTop: number = Math.max(thighMid, Math.min(stated.glutealFurrowHeight, crotch - 1));
  const thigh: number = best(thighMid, thighTop, (y) => leg(y).girth);
  const wrist: ISection = round("leftLowerArm", "leftHand", best(0.85, 1, (share) => -round("leftLowerArm", "leftHand", share).girth), "wristCircumference");
  const elbow: ISection = tapeIn(HUMAN_MEASURE_PLANES.elbowCircumference(stance));
  const forearm: IHumanMeasurePlane = seekHumanMeasure(
    HUMAN_MEASURE_RANGES.forearmCircumference(stance, Math.max(...elbow.points.map((point) => V.length(V.subtract(point, at("leftLowerArm")))))),
    (plane) => tapeIn(plane).girth);
  // A fifth of the way from radiale to stylion. Both lie on the bone from the elbow to the wrist.
  const calliper: ISection = round("leftLowerArm", "leftHand", 1 - (0.8 * stated.forearmLength + HUMAN_ARM_BONES_STYLION_WRIST) /
    V.length(V.subtract(at("leftHand"), at("leftLowerArm"))));
  const ball: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.ballOfFootCircumference(stance);
  const footUnit: IAutoMovieVector3 = V.normalize(V.subtract({ ...vectorOf(ball.point), y: 0 }, { ...ankle!, y: 0 }));
  const acrossFoot: IAutoMovieVector3 = V.cross(UP, footUnit);
  const heelIn = (plane: IHumanMeasurePlane, name?: Measure): number => {
    const ways: number[] = tapeIn(plane, name).points
      .map((point) => V.subtract(point, ankle!)).filter((off) => V.dot(off, footUnit) <= 0).map((off) => V.dot(off, acrossFoot));
    return Math.max(...ways) - Math.min(...ways);
  };
  const heel: IHumanMeasurePlane = seekHumanMeasure(HUMAN_MEASURE_RANGES.heelBreadth({ ...stance, floor: low }), heelIn);

  // Before the parts are joined the foot has an outline of its own inside that of the leg. The jaws close on both.
  const ankles: readonly IHumanSkinContour[] = cut(ankle!, UP).filter(({ points }) => points.every(({ x }) => x > 0));
  record("bimalleolarBreadth", ankle!.y, ankles.flatMap(({ faces }) => [...faces]));

  const bustSection: ISection = trunk(bust, "bustPointWidth");
  const waistSection: ISection = trunk(waist, "waistBreadth");
  const seatSection: ISection = hipAt(seat, "hipCircumference");

  const NO_BONE: string = "Firm pressure on the bone takes it, and the skin covers the bone.";
  const NO_MARK: string = "It ends at a landmark that leaves no mark on the skin.";
  const NO_CHIN: string = "It is taken under the floor of the chin, which was not given.";
  const RAISED: string = "It is taken with hanging arms, and the skin is laid with raised ones.";
  const ANGLE: string = "It is an angle or a share and no length.";
  return {
    stature: high - low,
    chestCircumference: bustSection.girth,
    chestBreadth: span(bustSection, "x"),
    chestDepth: span(bustSection, "z"),
    bustPointWidth: readHumanBustPointWidth(bustSection, stated.sex, NO_MARK),
    underbustCircumference: "The fold under the breast is no edge of the mesh.",
    waistCircumference: waistSection.girth,
    waistHeight: full ? NO_MARK : waist - low,
    waistBreadth: span(waistSection, "x"),
    waistDepth: span(waistSection, "z"),
    highHipCircumference: hipAt((waist + seat) / 2, "highHipCircumference").girth,
    hipCircumference: seatSection.girth,
    hipBreadth: span(seatSection, "x"),
    buttockDepth: span(seatSection, "z"),
    buttockHeight: seat - low,
    neckCircumference: input.chin ? neckAt(placeHumanNeckTape(input.chin, throat(input.chin.end[1]), stated.neckCircumference)[1], "neckCircumference") : NO_CHIN,
    neckBaseCircumference: readHumanNeckBaseGirth({
      cut,
      neckBack,
      sideNeckCenter: neckAxisAt(low + stated.sideNeckPointHeight),
    }),
    backNeckToWaist: back(waist, stated.cervicaleHeight),
    acrossBackShoulderWidth: shoulders(),
    sideNeckToBustPoint: NO_MARK,
    upperArmLength: NO_BONE,
    forearmLength: NO_BONE,
    upperArmCircumference: tapeIn(HUMAN_MEASURE_PLANES.upperArmCircumference(stance), "upperArmCircumference", true).girth,
    axillaryArmCircumference: tapeIn(HUMAN_MEASURE_PLANES.axillaryArmCircumference(stance, stated), "axillaryArmCircumference", true).girth,
    elbowCircumference: elbow.girth,
    forearmCircumference: tapeIn(forearm, "forearmCircumference").girth,
    forearmBreadth: hullSpan(calliper, "x"),
    forearmDepth: hullSpan(calliper, "y"),
    wristCircumference: wrist.girth,
    wristSkinBreadth: calipers(wrist)[1],
    wristDepth: calipers(wrist)[0],
    handCircumference: tapeIn(HUMAN_MEASURE_PLANES.handCircumference(stance), "handCircumference").girth,
    thumbBreadth: calipers(round("leftThumbProximal", "leftThumbDistal", 1, "thumbBreadth"))[1],
    inseam: crotch - ankle!.y,
    thighCircumference: leg(thigh, "thighCircumference").girth,
    lowerThighCircumference: NO_MARK,
    kneeCircumference: leg(low + stated.midpatellaHeight, "kneeCircumference").girth,
    calfCircumference: leg(calf, "calfCircumference").girth,
    calfHeight: calf - low,
    ankleCircumference: leg(best(ankle!.y, mix(ankle!, knee!, 0.5).y, (y) => -leg(y).girth), "ankleCircumference").girth,
    bimalleolarBreadth: readHumanMalleoli(ankles.flatMap(({ points }) => points), ankle!),
    heelBreadth: heelIn(heel, "heelBreadth"),
    ballOfFootCircumference: tapeIn(ball, "ballOfFootCircumference").girth,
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
  const find = (low: number, high: number, steps: number): number => {
    let [place, most]: [number, number] = [low, -Infinity];
    for (let i: number = 0; i <= steps; ++i) {
      const at: number = low + (high - low) * i / steps;
      const now: number = value(at);
      if (now > most) [place, most] = [at, now];
    }
    return place;
  };
  const near: number = find(from, to, STEPS);
  const step: number = (to - from) / STEPS;
  return find(Math.max(from, near - step), Math.min(to, near + step), FINER);
}

/** Levels that are tried from end to end. On a shank they lie about 7 mm apart. */
const STEPS: number = 48;
/** Levels that are tried between both neighbours of the best one, because a height is asked for to 2 mm. */
const FINER: number = 16;

/** How far a section reaches along an axis, forward or backward. */
function reach(section: ISection, axis: "x" | "z", side: 1 | -1): number {
  return section.points.reduce((most, point) => Math.max(most, side * point[axis]), -Infinity);
}

/** Extent of a section along an axis. */
function span(section: ISection, axis: "x" | "z"): number {
  return reach(section, axis, 1) + reach(section, axis, -1);
}

/** Caliper extent of a section's taut hull along one anatomical section axis. */
function hullSpan({ hull }: ISection, axis: "x" | "y"): number {
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (const point of hull) {
    if (point[axis] < low) low = point[axis];
    if (point[axis] > high) high = point[axis];
  }
  return high - low;
}

/** The least and the greatest width of a section between two parallel jaws. */
function calipers({ hull }: Pick<ISection, "hull">): readonly [least: number, greatest: number] {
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
