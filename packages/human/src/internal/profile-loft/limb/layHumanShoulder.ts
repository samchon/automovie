import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { HUMAN_SHOULDER_TURN } from "./HUMAN_SHOULDER_TURN";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { frameHumanLimb } from "./frameHumanLimb";
import { lineHumanShoulder } from "./lineHumanShoulder";

/** The arm's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
/** Two sections lie at least this far apart, in bones. Nearer ones would turn a small difference between them into a fold. */
const APART: number = 0.05;
/** The armpit stays between the head of the humerus and the middle of the upper arm. */
const ARMPIT: readonly [number, number] = [1.06, 1.36];
/**
 * Lay the root of the arm on the person's own shoulder.
 *
 * The outer line of the shoulder rises in the plane of the arm from the acromion over the deltoid,
 * is level where the muscle stands out farthest, and falls from there without a corner into the line of the upper arm.
 * Its farthest point stands out from the humerus as the breadth over the deltoids says, and has a section of its own. The
 * axillary girth is taken as far down the humerus as the armpit lies under the joint of a
 * hanging arm, square to the arm. That is how the person's heights are measured, wherever the arm is drawn.
 *
 * ESTIMATE: a parabola rises to the farthest point, a cubic that is level at both ends falls from it, and the skin lies on the acromion.
 * The breadth over the deltoids is taken seated with relaxed upper arms. No source tells how it
 * changes with a raised arm, so the deltoid keeps its thickness over the humerus. A broad trunk
 * pushes the relaxed arms aside, and the breadth then holds that way as well. The arm's own
 * section under the deltoid therefore limits what the breadth may say.
 *
 * The sections have the proportions of the person's sex, where a station states them.
 *
 * Before the joint the arm lies under the shoulder, whose upper line falls from the side of the neck to the acromion as
 * `lineHumanShoulder` says. A thick arm stands out over that line nowhere.
 *
 * @param form Arm whose stations are, in turn, that over the joint, that of the deltoid, that of the axillary girth, one between and that of the upper arm's girth.
 * @param joints The clavicle's joint with the breastbone, the shoulder, the elbow and the wrist, in millimetres: left, up and forward.
 * @param ridge The trunk's fitted width and slope at the side neck point. An isolated arm estimates the half width from a round neck.
 * @param notes Bounds that prevent the relaxed deltoid from reaching its requested half breadth.
 */
export function layHumanShoulder(
  form: IHumanLimbForm,
  joints: readonly AutoMovieVector3Tuple[],
  body: IMeasures,
  ridge?: IHumanLimbForm.IShoulder,
  notes?: IAutoMovieConstructionDiagnostic[],
): IHumanLimbForm {
  const armpit: number = form.stations.findIndex(
    ({ girth }) => girth.axillaryArmCircumference === 1,
  );
  const middle: number = form.stations.findIndex(
    ({ girth }) => girth.upperArmCircumference === 1,
  );
  if (armpit < 3 || middle !== armpit + 2) return form;
  const [, shoulder, elbow] = joints as readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb(
    joints,
    AHEAD,
  );
  // Half way down the bone the sections stand square to it. The side axis of a limb that runs down points to the body.
  const { along, side, front }: ReturnType<typeof frame> = frame(1.5);
  const outer: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(side, -1);
  const placeOf = (
    point: AutoMovieVector3Tuple,
    [from, to]: readonly [number, number],
  ): number =>
    AutoMovieGeometryIllinois.root((place) => frame.ahead(point, place), from, to, LEVEL, SEARCHES)
      ?? (frame.ahead(point, from) < 0 ? from : to);
  const stations: IHumanLimbForm.IStation[] = form.stations.map((
    { sex, ...station },
  ) =>
    ({ ...station, ratio: station.ratio * (sex && body.sex ? sex[body.sex] : 1) }));
  const upper: IHumanLimbForm.IStation = stations[middle]!;
  // The epicondyles lie at the distal end of the humerus. Project the
  // point on that bone into the curved section family, as at the stylion.
  // Keep an authored intervening section or the mid-arm tape of a short
  // humerus when the adult survey interval would overlap it.
  const joint: IHumanLimbForm.IStation | undefined = stations[middle + 1];
  const humerus: number = AutoMovieGeometrySolidVector.distance(elbow, shoulder);
  if (body.proximalElbowGirth !== undefined && joint?.girth.elbowCircumference === 1 &&
    joint.calipers?.[0] === "elbowSkinBreadth" && humerus > 0) {
    const across: number = 2 - 50 / humerus;
    const low: number = upper.place + APART;
    const high: number = joint.place - APART;
    if (low < across && across < high) {
      const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(elbow, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(shoulder, elbow), 50 / humerus));
      const place: number = placeOf(point, [low, high]);
      if (low < place && place < high) {
        // ESTIMATE. Neither survey gives calipers here. Interpolate the
        // unmarked section between the sex-specific arm and joint forms.
        // Only this tape has a new scale in the coupled square-tape fit.
        const t: number = (place - upper.place) / (joint.place - upper.place);
        const between = (a: number, b: number): number => a + t * (b - a);
        stations.splice(middle + 1, 0, {
          place, across, girth: { proximalElbowGirth: 1 },
          ratio: between(upper.ratio, joint.ratio),
          square: between(upper.square, joint.square),
          side: between(upper.side, joint.side),
          front: between(upper.front, joint.front),
        });
      }
    }
  }
  // The stylion offset is a physical length. Project the actual survey
  // point into the fitted frame before the forearm runs on under the palm.
  if (form === HUMAN_ARM_FORM && joints.length > 3) {
    const index: number = stations.findIndex(({ girth }) => girth.wristCircumference === 1);
    const bone: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints[3]!, elbow);
    const length: number = AutoMovieGeometrySolidVector.norm(bone);
    if (index > 0 && length > HUMAN_ARM_BONES_STYLION_WRIST) {
      const stylion: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints[3]!, AutoMovieGeometrySolidVector.scale(bone, HUMAN_ARM_BONES_STYLION_WRIST / length));
      const from: number = stations[index - 1]!.place + APART;
      const to: number = stations[index + 1]!.place - APART;
      const place: number = placeOf(stylion, [from, to]);
      if (place > from && place < to) stations[index] = { ...stations[index]!, place };
    }
  }
  // Calipers close one fifth of the way from radiale to stylion.
  // The station follows the curved centreline, the tape the straight bone.
  if (form === HUMAN_ARM_FORM && joints.length > 3 && body.forearmLength !== undefined &&
    (body.forearmBreadth !== undefined || body.forearmDepth !== undefined)) {
    const bone = AutoMovieGeometrySolidVector.sub(joints[3]!, elbow);
    const share = 1 - (0.8 * body.forearmLength + HUMAN_ARM_BONES_STYLION_WRIST) / AutoMovieGeometrySolidVector.norm(bone);
    const index = stations.findIndex(({ section }) => section === "forearm");
    const from = stations[index - 1]!.place + APART;
    const to = stations[index + 1]!.place - APART;
    if (2 + share > from && 2 + share < to) {
      const point = AutoMovieGeometrySolidVector.add(elbow, AutoMovieGeometrySolidVector.scale(bone, share));
      stations[index] = { ...stations[index]!, place: placeOf(point, [from, to]), across: 2 + share };
    }
  }
  if (body.axillaHeight !== undefined) {
    const { point }: IHumanMeasurePlane = HUMAN_MEASURE_PLANES.axillaryArmCircumference(
      { joints: { leftUpperArm: shoulder, leftLowerArm: elbow } },
      { axillaHeight: body.axillaHeight },
    );
    const place: number = placeOf(point, ARMPIT);
    stations[armpit -
      1] =
      { ...stations[armpit - 1]!, place: (stations[armpit - 2]!.place + place) / 2 };
    // The place counts on the middle line, which leaves the bone, and the tape lies where the armpit does on the bone.
    stations[armpit] =
      { ...stations[armpit]!, place, across: 1 + AutoMovieGeometrySolidVector.dot(along, AutoMovieGeometrySolidVector.sub(point, shoulder)) / AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(elbow, shoulder)) };
    stations[armpit +
      1] =
      { ...stations[armpit + 1]!, place: (place + upper.place) / 2 };
  }
  const { biacromialBreadth, bideltoidBreadth, axillaryArmCircumference, upperArmCircumference, sideNeckPointHeight, neckCircumference } = body;
  const acromialHeight = ridge?.base ?? body.acromialHeight;
  if (acromialHeight === undefined || biacromialBreadth === undefined || bideltoidBreadth === undefined
    || axillaryArmCircumference === undefined || upperArmCircumference === undefined) return { ...form, stations };

  // The acromion and the centre of the humeral head have different depths.
  // Use the same shoulder point as the skeleton and the tape across the back.
  const forward: number = body.cervicaleForward === undefined
    ? shoulder[2]
    : humanAcromionForward({
        cervicaleForward: body.cervicaleForward,
        biacromialBreadth,
      });
  const acromion: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    [biacromialBreadth / 2, acromialHeight, forward],
    shoulder,
  );
  // ESTIMATE: the round section that sizes the buried root fits between
  // the acromion and armpit, but must still span the humeral head to
  // the acromion in front view. Beyond that, extra girth belongs to the
  // free arm. Keep the full deltoid breadth and both measured tapes.
  const opening: number = body.axillaHeight === undefined ? 0 : acromialHeight - body.axillaHeight;
  let scale: number = 1;
  if (form === HUMAN_ARM_FORM && opening > 0 && axillaryArmCircumference > Math.PI * opening) {
    const diameter: number = 2 * AutoMovieGeometryMath.hypot(acromion[0], acromion[1]);
    scale = Math.min(1, Math.PI * Math.max(opening, diameter) / axillaryArmCircumference);
    for (let i = 0; i < armpit - 1; ++i) {
      const station: IHumanLimbForm.IStation = stations[i]!;
      stations[i] = { ...station, girth: { axillaryArmCircumference: station.girth.axillaryArmCircumference! * scale } };
    }
  }
  const offset: number = AutoMovieGeometrySolidVector.dot(acromion, front);
  /** Where the line starts, along the humerus from its joint and out from it. */
  const [from, start]: [number, number] = [
    AutoMovieGeometrySolidVector.dot(acromion, along),
    AutoMovieGeometrySolidVector.dot(acromion, outer),
  ];
  const to: number = (upper.place - 1) * humerus;
  const end: number = upperArmCircumference / (2 *
    Math.PI) *
    (2 / (1 +
    upper.ratio) -
    upper.side);
  const { girth: { axillaryArmCircumference: share = 1 }, ratio: under }: IHumanLimbForm.IStation = stations[armpit -
    1]!;
  const own: number = share * axillaryArmCircumference / (2 *
    Math.PI) * 2 /
    (1 +
    under);
  const requested: number = bideltoidBreadth / 2 - shoulder[0];
  const cap: number = Math.max(Math.min(requested, own + DELTOID * biacromialBreadth), start, end);
  if (cap !== requested && notes) {
    const bound = cap === start ? "acromion" : cap === end ? "upper arm" : "estimated deltoid thickness";
    notes.push({
      node: "arm",
      contract: "the relaxed deltoid guide reaches half the bideltoidBreadth",
      detail: `The ${bound} limits the guide to ${(shoulder[0] + cap).toFixed(2)} mm from the midline. Requested ${(bideltoidBreadth / 2).toFixed(2)} mm, residual ${(cap - requested).toFixed(2)} mm.`,
    });
  }
  // Along a hanging arm, where the acromion lies over the joint. The muscle keeps its place on the humerus of a raised one.
  const over: number = acromialHeight - shoulder[1];
  const descent: number = body.deltoidHeight ?? CAP * (humerus + over);
  const earliest = body.deltoidHeight !== undefined && start !== cap ? from + LEVEL : from;
  const level: number = Math.max(earliest, Math.min(to - LEVEL, descent - over));
  if (body.deltoidHeight !== undefined && level !== descent - over)
    notes?.push({
      node: "arm", contract: "the deltoid crest lies between the acromion and the upper arm tape",
      detail: `Requested deltoidHeight ${descent} mm. The crest is ${level + over} mm down, residual ${level + over - descent} mm.`,
    });
  // ESTIMATE: carry the centre of the deltoid along the humerus. The form gives its depth at
  // the joint, the usual crest and the armpit. A crest moved nearer the joint still covers more
  // of the head behind it. Read the three depths before adding the acromial offset at the root.
  const pit = form.stations[armpit]!;
  const crest = form.stations[armpit - 1]!;
  const head = form.stations[armpit - 2]!;
  const across = stations[armpit]!.across;
  if (
    typeof across === "number" &&
    across > 1 &&
    head.place < crest.place &&
    crest.place < pit.place
  ) {
    const usual = (crest.place - head.place) / (pit.place - head.place);
    const at = Math.max(0, Math.min(1, level / ((across - 1) * humerus)));
    const depth = at < usual
      ? head.front + (crest.front - head.front) * at / usual
      : crest.front + (pit.front - crest.front) * (at - usual) / (1 - usual);
    // The rear offset still follows the root here. Scaling it with
    // the full arm would push the fold through the back again just
    // before the measured section returns inside the trunk.
    stations[armpit - 1] = { ...stations[armpit - 1]!, front: depth * scale };
  }
  const arc = (way: number): AutoMovieVector3Tuple => {
    const up: number = way < level ? (level - way) / (level - from) : 0;
    const down: number = Math.min(1, Math.max(0, (way - level) / (to - level)));
    // Carry the depth of the starting point on the same parabola. At
    // the widest section both offsets level out in the humeral plane.
    return AutoMovieGeometrySolidVector.add(
      shoulder,
      AutoMovieGeometrySolidVector.combine([
        [way, along],
        [offset * up * up, front],
        [
          cap - (cap - start) * up * up - (cap - end) * down * down * (3 - 2 * down),
          outer,
        ],
      ]),
    );
  };
  const firstPoint = arc(from);
  const lastPoint = arc(to);
  const layOutside = (index: number): void => {
    const station: IHumanLimbForm.IStation = stations[index]!;
    const { place } = station;
    const { origin, along: normal, side: inner, front: local } = frame(place);
    const outside: number = AutoMovieGeometrySolidVector.dot(inner, AutoMovieGeometrySolidVector.sub(origin, planePoint(arc, from, to, normal, origin, firstPoint, lastPoint, true)));
    // ESTIMATE: the deltoid over the humeral head carries the depth of
    // its acromial attachment down the same parabola as the outer line.
    // Take its share at the joint (way zero), not at the slanting plane's
    // outer edge. The widest section already lies in the humeral plane.
    let shift: number = 0;
    if (index === armpit - 2 && from < 0 && level > 0) {
      const up: number = level / (level - from);
      const radius: number = (station.girth.axillaryArmCircumference ??
        0) * axillaryArmCircumference /
        (2 *
        Math.PI);
      if (radius > 0)
        shift = (forward -
        shoulder[2]) * local[2] * up * up / radius;
    }
    stations[index] = { ...station, outside, front: station.front + shift };
  };
  const first: number = placeOf(firstPoint, [
    stations[armpit - 3]!.place + APART,
    stations[armpit]!.place - 2 * APART,
  ]);
  stations[armpit - 2] = { ...stations[armpit - 2]!, place: first };
  const peak = arc(level);
  const place = placeOf(peak, [first + APART, stations[armpit]!.place - APART]);
  stations[armpit - 1] = { ...stations[armpit - 1]!, place };
  if (body.deltoidHeight !== undefined && notes) {
    const gap = frame.ahead(peak, place);
    if (Math.abs(gap) > LEVEL)
      notes.push({
        node: "arm", contract: "the deltoid section passes through the stated crest",
        detail: `The ordered section misses the crest at deltoidHeight ${descent} mm by ${gap.toFixed(3)} mm along its normal.`,
      });
  }
  for (let i: number = armpit - 2; i < middle; ++i) layOutside(i);
  const half = ridge?.half ?? (neckCircumference === undefined ? undefined : neckCircumference / (2 * Math.PI));
  if (sideNeckPointHeight === undefined || sideNeckPointHeight <= acromialHeight || half === undefined)
    return { ...form, stations };

  // Read the same side of the standing trunk for both humeri. Between
  // measured planes the chord remains within their two depths.
  const depths = ridge?.depths;
  const depthAt = (up: number): number => {
    if (!depths?.length) return forward;
    for (let i = 1; i < depths.length; ++i) {
      const [end, next] = depths[i]!;
      if (up > end) continue;
      const [start, first] = depths[i - 1]!;
      return first + (next - first) * (up - start) / (end - start);
    }
    return depths.at(-1)![1];
  };
  /** Point of the line from the acromion to the side of the neck at a share of its height. */
  const lineAt = (rise: number): AutoMovieVector3Tuple => {
    const up = acromialHeight + rise * (sideNeckPointHeight - acromialHeight);
    return [
      biacromialBreadth / 2 + lineHumanShoulder(rise, ridge?.turn) * (half - biacromialBreadth / 2),
      up,
      depthAt(up),
    ];
  };
  const startPoint = lineAt(0);
  const endPoint = lineAt(1);
  // A single measured depth chord and the rising shoulder parabola
  // give a quadratic distance to every fixed plane. Keep the original
  // search across a change of depth slope or a nearly tangent plane.
  const single = !depths || depths.length < 2 || (depths.length === 2 &&
    depths[0]![0] === acromialHeight && depths[1]![0] === sideNeckPointHeight);
  const bend = (biacromialBreadth / 2 - half) * (1 - (ridge?.turn ?? HUMAN_SHOULDER_TURN));
  for (let i: number = 0; i < armpit - 2; ++i) {
    const { place }: IHumanLimbForm.IStation = stations[i]!;
    const { origin, along: normal, side: inner } = frame(place);
    const a = AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(startPoint, origin));
    const b = AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(endPoint, origin));
    const cut = (): AutoMovieVector3Tuple => {
      if (Math.abs(a) <= LEVEL) return startPoint;
      if (Math.abs(b) <= LEVEL) return endPoint;
      if ((a > 0) === (b > 0)) return a < 0 ? startPoint : endPoint;
      if (single) {
        const curve = normal[0] * bend;
        const slope = b - a - curve;
        // Distance is a + slope*t + curve*t². Bound its slope below
        // and the ceiling slope above over the entire span. Two accepted
        // roots may differ by at most a tenth of a millimetre in height.
        const least = Math.abs(b - a) - Math.abs(curve);
        const most = Math.abs(AutoMovieGeometrySolidVector.dot(inner, AutoMovieGeometrySolidVector.sub(endPoint, startPoint))) + Math.abs(inner[0] * bend);
        if (least > 0 && 2 * LEVEL * most <= 0.1 * least) {
          const rise = curve === 0 ? -a / slope
            : -2 * a / (slope + Math.sign(b) * Math.sqrt(slope * slope - 4 * curve * a));
          if (rise > 0 && rise < 1) {
            const point = lineAt(rise);
            if (Math.abs(AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(point, origin))) <= LEVEL) return point;
          }
        }
      }
      return planePoint(lineAt, 0, 1, normal, origin, startPoint, endPoint, false);
    };
    // The tape changes the radius and the deltoid can stand past the
    // bare ellipse. Apply the limit to the fitted skin in fitHumanLimb.
    stations[i] = { ...stations[i]!, ceiling: -AutoMovieGeometrySolidVector.dot(inner, AutoMovieGeometrySolidVector.sub(cut(), origin)) };
  }
  return { ...form, stations };
}

/** The section stays fixed while the arc moves. Reuse the point accepted by the search. */
function planePoint(
  at: (way: number) => AutoMovieVector3Tuple, from: number, to: number,
  normal: AutoMovieVector3Tuple, origin: AutoMovieVector3Tuple,
  first: AutoMovieVector3Tuple, last: AutoMovieVector3Tuple, outward: boolean,
): AutoMovieVector3Tuple {
  let previous = from;
  let point = first;
  const read = (way: number): AutoMovieVector3Tuple => {
    if (way === from) return first;
    if (way === to) return last;
    if (way !== previous) {
      previous = way;
      point = at(way);
    }
    return point;
  };
  const distance = (way: number) => AutoMovieGeometrySolidVector.dot(normal, AutoMovieGeometrySolidVector.sub(read(way), origin));
  const way = AutoMovieGeometryIllinois.root(distance, from, to, LEVEL, SEARCHES);
  if (way !== null) return read(way);
  return (outward ? distance(from) > 0 : distance(from) < 0) ? first : last;
}

/**
 * The deltoid moves the outer side of the arm at most this share of the breadth over the acromia
 * farther out than half the breadth of its section. ESTIMATE: 9 mm on the average man of
 * ANSUR 1988, 397 mm broad. The average woman has 4.
 */
const DELTOID: number = 0.023;
/**
 * The deltoid stands out farthest at this share of the way from the acromion down to the elbow. ESTIMATE: 65 mm down on a woman and
 * 75 on a man, where the skin lies some 15 mm outside the acromion over the head of the humerus, 15 mm of muscle and 5 to 8 of fat
 * (PMC8203697, PMC10239006). The muscle ends on its tuberosity, 134 to 141 mm down, before the girth of the upper arm is taken.
 */
const CAP: number = 0.22;
/** A place is found to this distance of its section, in millimetres. */
const LEVEL: number = 1e-3;

const SEARCHES: number = 40;

type IMeasures = Partial<Pick<IAutoMovieHumanBodyMeasures,
  "axillaHeight" | "acromialHeight" | "biacromialBreadth" | "bideltoidBreadth" | "axillaryArmCircumference" | "upperArmCircumference"
  | "forearmLength" | "forearmBreadth" | "forearmDepth" | "deltoidHeight"
  | "sideNeckPointHeight" | "neckCircumference" | "cervicaleForward" | "sex">> & Pick<IHumanGirths, "proximalElbowGirth">;
