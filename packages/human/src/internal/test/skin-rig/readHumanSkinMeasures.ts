import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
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
import { leanHumanNeckTape } from "../../measure-landmarks/leanHumanNeckTape";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import { seekHumanMeasure } from "../../measure-landmarks/seekHumanMeasure";
import type { IHumanChinFloor } from "../../profile-loft/face/IHumanChinFloor";
import { squareHumanNeckTape } from "../../profile-loft/limb/squareHumanNeckTape";
import { failHumanSurveyCut } from "./failHumanSurveyCut";
import { findHumanBustLevel } from "./findHumanBustLevel";
import { findHumanLevel } from "./findHumanLevel";
import { findHumanWaistLevel } from "./findHumanWaistLevel";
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
 * @param input Skin in metres forward, up and right, joints in millimetres left, up and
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
  /**
   * How far the breasts and the latissimus reach beyond the ribs at a height, both sides together, as `flankHumanRibs` tells. Without it the
   * breadth of the chest is that of the whole skin.
   *
   * @reference ANSUR 1988 (NATICK/TR-89/044), chest breadth (32): "Breast tissue and latissimus dorsi muscle tissue are NOT included in this
   *   measurement if they extend beyond the rib cage."
   */
  readonly flanks?: (height: number) => number;
  /** Only the independently triangulated torso carries a chest tape. */
  readonly separateTrunk?: boolean;
  readonly onBust?: (height: number, face: number, owner: string | undefined, length: number) => void;
  /** Retain the selected section heights and incident owner names for a failed survey. */
  readonly sections?: Map<string, string>;
}): Readonly<Record<Measure, number | string>> {
  const { indices, stated } = input;
  let low = Infinity;
  let high = -Infinity;
  const positions: Float64Array = new Float64Array(input.positions.length);
  for (let i: number = 0; i < positions.length; i += 3) {
    positions[i] = -1000 * input.positions[i + 2]!;
    positions[i + 1] = 1000 * input.positions[i + 1]!;
    positions[i + 2] = 1000 * input.positions[i]!;
    low = Math.min(low, positions[i + 1]!);
    high = Math.max(high, positions[i + 1]!);
  }
  const cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[] =
    prepareHumanSkinContours({ positions, indices });
  const at = (name: string): IAutoMovieVector3 => {
    const [x, y, z]: AutoMovieVector3Tuple = input.joints[name]!;
    return { x, y, z };
  };
  const mix = (a: IAutoMovieVector3, b: IAutoMovieVector3, share: number): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.add(a, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(b, a), share));

  // The index of each crossed triangle stays with its chord. Read only the
  // final sections, never another cut or a second search for a maximum.
  function describe(name: string, section: string): void {
    if (!input.sections) return;
    const prior = input.sections.get(name);
    input.sections.set(name, prior ? `${prior} / ${section}` : section);
  }
  function record(name: Measure, height: number, faces: readonly number[]): void {
    if (!input.surface || !input.sections) return;
    const { owners, coordinates } = input.surface;
    const names = new Set<string>();
    for (const face of faces)
      for (let corner = 0; corner < 3; ++corner)
        names.add(owners[coordinates[3 * indices[3 * face + corner]!]!]!);
    const section = `y=${height.toFixed(2)}, ${faces.length} chords, ${[...names].join("+")}`;
    describe(name, section);
  }
  /** Tape round the skin nearest to a point, across a way. That of a limb leaves out the outlines that reach over the median, as the trunk's does. */
  function tape(point: IAutoMovieVector3, normal: IAutoMovieVector3, name?: Measure, limb: boolean = false): ISection {
    const outlines: IHumanSkinContour[] = cut(point, AutoMovieGeometryVector3.normalize(normal));
    return tapeRound(limb ? outlines.filter(({ points }) => points.every(({ x }) => x > 0)) : outlines, point, normal, name);
  }
  /** Tape round the one of some outlines that is nearest to a point in their plane. */
  function tapeRound(outlines: readonly IHumanSkinContour[], point: IAutoMovieVector3, normal: IAutoMovieVector3, name?: Measure): ISection {
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(normal);
    // A level cut keeps left and front as its axes.
    const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.cross(up, Math.abs(up.z) > 0.9 ? UP : FRONT), up));
    const found: ReturnType<typeof findHumanSkinTape> = findHumanSkinTape(outlines, point, { left: AutoMovieGeometryVector3.cross(up, front), front, up });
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
    tape(mix(at(from), at(to), share), AutoMovieGeometryVector3.subtract(at(to), at(from)), name, limb);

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
  const surface = input.surface && { ...input.surface, indices };
  const hipAt = (y: number, name?: Measure): ISection => {
    const center: IAutoMovieVector3 = { x: 0, y, z: hips!.z };
    const hip: ReturnType<typeof readHumanHipTape> = readHumanHipTape(cut(center, UP), center, surface);
    if (name) for (const part of hip.parts) record(name, y, part.faces);
    return hip;
  };
  const failures: string[] = [];
  function read<T>(name: string, measure: () => T): T | undefined {
    try {
      return measure();
    } catch (error) {
      failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }
  }
  const seat = read("seat", () => findHumanLevel(stated.glutealFurrowHeight, spine.y, (y) => reach(hipAt(y), "z", -1)));
  // The calf belly lies strictly below the infrapatellar narrowing below the knee (ANSUR II #22).
  const calf = read("calf", () => {
    const subKnee: number = findHumanLevel(mix(ankle!, knee!, 0.7).y, knee!.y, (y) => -leg(y).girth);
    return findHumanLevel(ankle!.y, subKnee, (y) => leg(y).girth);
  });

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
    const length = squareHumanNeckTape(([x, y, z]) => {
      const normal: IAutoMovieVector3 = { x, y, z };
      const bone: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(atlas!, neck!);
      const inside: IAutoMovieVector3 = mix(neck!, atlas!, AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(front, neck!), normal) / AutoMovieGeometryVector3.dot(bone, normal));
      const outlines: readonly IHumanSkinContour[] = cut(inside, normal);
      const both: readonly IHumanSkinContour[] = outlines.filter(({ points }) => (["x", "z"] as const).every((axis) =>
        points.some((point) => point[axis] < inside[axis]) && points.some((point) => point[axis] > inside[axis])));
      return tapeRound(both.length < 2 ? outlines : [{
        points: both.flatMap(({ points }) => points), chords: [], faces: both.flatMap(({ faces }) => faces),
      }], inside, normal, name).girth;
    }, leanHumanNeckTape([front.x, front.y, front.z], [atlas!.x, atlas!.y, atlas!.z], stated.neckCircumference));
    if (length === null) throw new Error(`No closed neck tape at height ${height}.`);
    return length;
  };
  /** Length of the median skin of the back between two heights. */
  const back = (low: number, high: number): number => {
    const faces: number[] = [];
    const length: number = median.reduce((sum, [a, b, face]) => {
      const [from, to]: [IAutoMovieVector3, IAutoMovieVector3] = a.y < b.y ? [a, b] : [b, a];
      if (from.y >= high || to.y <= low) return sum;
      const start: IAutoMovieVector3 = from.y < low ? mix(from, to, (low - from.y) / (to.y - from.y)) : from;
      const end: IAutoMovieVector3 = to.y > high ? mix(from, to, (high - from.y) / (to.y - from.y)) : to;
      const middle: IAutoMovieVector3 = mix(start, end, 0.5);
      const inside: number = mix(hips!, neck!, (middle.y - hips!.y) / (neck!.y - hips!.y)).z;
      if (middle.z >= inside) return sum;
      if (input.sections) faces.push(face);
      return sum + AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(end, start));
    }, 0);
    record("backNeckToWaist", low, faces);
    return length;
  };

  /** Suprasternale and the throat half way up to a height. */
  const throat = (end: number): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] => {
    const notch: number = low + stated.suprasternaleHeight;
    const [first, second]: AutoMovieVector3Tuple[] = [notch, (notch + end) / 2].map((height) => [0, height, medianAt(height, 1).z]);
    return [first!, second!];
  };
  const neckBack = read("cervicale", () => backAt(low + stated.cervicaleHeight));
  const sideNeckCenter = neckAxisAt(low + stated.sideNeckPointHeight);
  const base = neckBack && read("neckBaseCircumference", () => readHumanNeckBaseGirth({
    cut, neckBack, sideNeckCenter,
  }));
  /** Tape between the skin straight over both acromia, over the back neck point. */
  const shoulders = (): number => readHumanShoulderWidth({
    positions: input.positions,
    indices,
    joints: input.joints,
    stated,
    cut,
    neckBack: neckBack!,
  });
  const crotch: number = Math.min(...median.map(([a]) => a.y).filter((y) => y > knee!.y));
  if (input.sections) {
    record("inseam", crotch, median.filter(([a]) => a.y === crotch).map(([, , face]) => face));
    if (neckBack) describe("neckBaseCircumference",
      `back y=${neckBack.y.toFixed(2)}, side y=${(low + stated.sideNeckPointHeight).toFixed(2)}, z=${neckBack.z}, cut=${JSON.stringify(base)}`);
  }
  // Thigh girth is taken on one separated thigh strictly below the crotch (ANSUR II #88).
  const thighMid: number = mix(knee!, at("leftUpperLeg"), 0.5).y;
  const thighTop: number = Math.max(thighMid, Math.min(stated.glutealFurrowHeight, crotch - 1));
  const thigh = read("thighCircumference", () => {
    const height = findHumanLevel(thighMid, thighTop, (y) => leg(y).girth);
    return leg(height, "thighCircumference").girth;
  });
  const wrist = read("wristCircumference", () => round("leftLowerArm", "leftHand",
    findHumanLevel(0.85, 1, (share) => -round("leftLowerArm", "leftHand", share).girth), "wristCircumference"));
  const wristSpan = wrist && calipers(wrist);
  const elbow = read("elbowCircumference", () => tapeIn(HUMAN_MEASURE_PLANES.elbowCircumference(stance)));
  const forearm = elbow && read("forearmCircumference", () => {
    const plane = seekHumanMeasure(
      HUMAN_MEASURE_RANGES.forearmCircumference(stance, Math.max(...elbow.points.map((point) => AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(point, at("leftLowerArm")))))),
      (one) => tapeIn(one).girth);
    return tapeIn(plane, "forearmCircumference").girth;
  });
  // A fifth of the way from radiale to stylion. Both lie on the bone from the elbow to the wrist.
  const calliper = read("forearm calipers", () => round("leftLowerArm", "leftHand", 1 - (0.8 * stated.forearmLength + HUMAN_ARM_BONES_STYLION_WRIST) /
    AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(at("leftHand"), at("leftLowerArm")))));
  const ball: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.ballOfFootCircumference(stance);
  const footUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract({ ...vectorOf(ball.point), y: 0 }, { ...ankle!, y: 0 }));
  const acrossFoot: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(UP, footUnit);
  const heelIn = (plane: IHumanMeasurePlane, name?: Measure): number => {
    const ways: number[] = tapeIn(plane, name).points
      .map((point) => AutoMovieGeometryVector3.subtract(point, ankle!)).filter((off) => AutoMovieGeometryVector3.dot(off, footUnit) <= 0).map((off) => AutoMovieGeometryVector3.dot(off, acrossFoot));
    const far: number = Math.max(...ways);
    const near: number = Math.min(...ways);
    if (name && input.sections) describe("heel jaws", `level ${plane.point[1]}, across ${near} to ${far} mm, ${ways.length} points behind the ankle`);
    return far - near;
  };
  const heel = read("heelBreadth", () => heelIn(seekHumanMeasure(HUMAN_MEASURE_RANGES.heelBreadth({ ...stance, floor: low }), heelIn), "heelBreadth"));

  // Before the parts are joined the foot has an outline of its own inside that of the leg. The jaws close on both.
  const ankles: readonly IHumanSkinContour[] = cut(ankle!, UP).filter(({ points }) => points.every(({ x }) => x > 0));
  record("bimalleolarBreadth", ankle!.y, ankles.flatMap(({ faces }) => [...faces]));
  const jaws = (degrees: number, first: IAutoMovieVector3, last: IAutoMovieVector3): void => {
    const owner = (point: IAutoMovieVector3): string => {
      const line = ankles.find(({ points }) => points.includes(point));
      if (!line) return "joint";
      if (!surface) return `contour ${ankles.indexOf(line)}`;
      const index = line.points.indexOf(point);
      const names = new Set<string>();
      for (const [i, chord] of line.chords.entries()) {
        if (!chord.includes(index)) continue;
        const face = line.faces[i]!;
        for (let j = 0; j < 3; ++j) names.add(surface.owners[surface.coordinates[3 * indices[3 * face + j]!]!]!);
      }
      return [...names].join("+");
    };
    describe("ankle jaws", `${degrees} degrees, ${owner(first)} ${JSON.stringify(first)}, ${owner(last)} ${JSON.stringify(last)}`);
  };

  const seatSection = seat === undefined ? undefined : read("hipCircumference", () => hipAt(seat, "hipCircumference"));

  const NO_BONE: string = "Firm pressure on the bone takes it, and the skin covers the bone.";
  const NO_MARK: string = "It ends at a landmark that leaves no mark on the skin.";
  const NO_CHIN: string = "It is taken under the floor of the chin, which was not given.";
  const RAISED: string = "It is taken with hanging arms, and the skin is laid with raised ones.";
  const ANGLE: string = "It is an angle or a share and no length.";
  // A missing chest level also leaves the top of the waist search
  // unknown. Preserve the other readings before attempting either tape.
  const chin = input.chin;
  const independent = {
    stature: high - low,
    underbustCircumference: "The fold under the breast is no edge of the mesh.",
    hipCircumference: seatSection?.girth,
    hipBreadth: seatSection && span(seatSection, "x"),
    buttockDepth: seatSection && span(seatSection, "z"),
    buttockHeight: seat === undefined ? undefined : seat - low,
    neckCircumference: chin ? neckBack && base && read("neckCircumference", () => neckAt(placeHumanNeckTape(chin, throat(chin.end[1]), [
      [0, neckBack.y, neckBack.z], [0, base.middle.y, base.middle.z],
    ])[1], "neckCircumference")) : NO_CHIN,
    neckBaseCircumference: base?.girth,
    acrossBackShoulderWidth: neckBack && read("acrossBackShoulderWidth", shoulders),
    sideNeckToBustPoint: NO_MARK,
    upperArmLength: NO_BONE,
    forearmLength: NO_BONE,
    upperArmCircumference: read("upperArmCircumference", () => tapeIn(HUMAN_MEASURE_PLANES.upperArmCircumference(stance), "upperArmCircumference", true).girth),
    axillaryArmCircumference: read("axillaryArmCircumference", () => tapeIn(HUMAN_MEASURE_PLANES.axillaryArmCircumference(stance, stated), "axillaryArmCircumference", true).girth),
    elbowCircumference: elbow?.girth,
    forearmCircumference: forearm,
    forearmBreadth: calliper && hullSpan(calliper, "x"),
    forearmDepth: calliper && hullSpan(calliper, "y"),
    wristCircumference: wrist?.girth,
    wristSkinBreadth: wristSpan?.[1],
    wristDepth: wristSpan?.[0],
    handCircumference: read("handCircumference", () => tapeIn(HUMAN_MEASURE_PLANES.handCircumference(stance), "handCircumference").girth),
    thumbBreadth: read("thumbBreadth", () => calipers(round("leftThumbProximal", "leftThumbDistal", 1, "thumbBreadth"))[1]),
    inseam: crotch - ankle!.y,
    thighCircumference: thigh,
    lowerThighCircumference: NO_MARK,
    kneeCircumference: read("kneeCircumference", () => leg(low + stated.midpatellaHeight, "kneeCircumference").girth),
    calfCircumference: calf === undefined ? undefined : read("calfCircumference", () => leg(calf, "calfCircumference").girth),
    calfHeight: calf === undefined ? undefined : calf - low,
    ankleCircumference: read("ankleCircumference", () => leg(findHumanLevel(ankle!.y, mix(ankle!, knee!, 0.5).y, (y) => -leg(y).girth), "ankleCircumference").girth),
    bimalleolarBreadth: read("bimalleolarBreadth", () => readHumanMalleoli(ankles.flatMap(({ points }) => points), ankle!, input.sections && jaws)),
    heelBreadth: heel,
    ballOfFootCircumference: read("ballOfFootCircumference", () => tapeIn(ball, "ballOfFootCircumference").girth),
    ballOfFootLength: NO_BONE,
    heelAnkleCircumference: NO_MARK,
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
  // The belly can stand before the chest. The tape from the neck sets the level.
  const bust = read("sideNeckToBustPoint", () => findHumanBustLevel({
    owner: surface && ((face) => [0, 1, 2].map((corner) => surface.owners[surface.coordinates[3 * indices[3 * face + corner]!]!]).join("+")),
    belongs: surface && input.separateTrunk ? (face) => surface.owners[surface.coordinates[3 * indices[3 * face]!]!] === "trunk" : undefined,
    record: (y, face, length, side, point) => {
      input.onBust?.(y, face, surface?.owners[surface.coordinates[3 * indices[3 * face]!]!], length);
      record("sideNeckToBustPoint", y, [face]);
      if (input.sections) describe("bust tape", `face=${face}, length=${length}, error=${length - stated.sideNeckToBustPoint} mm, ${JSON.stringify(side)} to ${JSON.stringify(point)}`);
    },
    cut, stated, neck: sideNeckCenter,
    ...(base && { support: base.support }),
    axisAt: neckAxisAt, low: spine.y, high: at("leftUpperArm").y,
  }));
  const waist = bust === undefined ? undefined : read("waist", () => findHumanWaistLevel(
    (height) => trunk(height).girth, mix(hips!, spine, 0.5).y, Math.min(at("chest").y, bust), stated, low));
  const chest = bust === undefined ? undefined : read("chest", () => trunk(bust, "bustPointWidth"));
  if (input.sections && chest) {
    const front = chest.points.reduce((a, b) => b.z > a.z ? b : a);
    describe("chest section", `front=${JSON.stringify(front)}, girth=${chest.girth}, width=${span(chest, "x")}, depth=${span(chest, "z")}`);
  }
  const middle = waist && read("waistBreadth", () => trunk(waist.height, "waistBreadth"));
  const readings = {
    ...independent,
    chestCircumference: chest?.girth,
    chestBreadth: chest && span(chest, "x") - (input.flanks?.(bust!) ?? 0),
    chestDepth: chest && span(chest, "z"),
    bustPointWidth: chest && read("bustPointWidth", () => readHumanBustPointWidth(chest, stated.sex, NO_MARK)),
    waistCircumference: middle?.girth,
    waistHeight: waist && (waist.marked ? waist.height - low : NO_MARK),
    waistBreadth: middle && span(middle, "x"),
    waistDepth: middle && span(middle, "z"),
    highHipCircumference: waist && seat !== undefined
      ? read("highHipCircumference", () => hipAt((waist.height + seat) / 2, "highHipCircumference").girth) : undefined,
    backNeckToWaist: waist && read("backNeckToWaist", () => back(waist.height, low + stated.cervicaleHeight)),
  };
  if (failures.length) throw failHumanSurveyCut(new Error(failures.join("\\n")), readings);
  // Only failed cuts or their dependants can have no value.
  return readings as Record<Measure, number | string>;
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
