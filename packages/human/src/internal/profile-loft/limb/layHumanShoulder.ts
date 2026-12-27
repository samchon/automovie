import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { humanAcromionForward } from "../../arm/shoulder-datum/humanAcromionForward";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanMeasurePlane } from "../../measure-landmarks/IHumanMeasurePlane";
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
 */
export function layHumanShoulder(
  form: IHumanLimbForm,
  joints: readonly AutoMovieVector3Tuple[],
  body: IMeasures,
  ridge?: IHumanLimbForm.IShoulder,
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
  const outer: AutoMovieVector3Tuple = V.scale(side, -1);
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
      { ...stations[armpit]!, place, across: 1 + V.dot(along, V.sub(point, shoulder)) / V.norm(V.sub(elbow, shoulder)) };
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
  const acromion: AutoMovieVector3Tuple = V.sub(
    [biacromialBreadth / 2, acromialHeight, forward],
    shoulder,
  );
  const offset: number = V.dot(acromion, front);
  /** Where the line starts, along the humerus from its joint and out from it. */
  const [from, start]: [number, number] = [
    V.dot(acromion, along),
    V.dot(acromion, outer),
  ];
  const humerus: number = V.norm(V.sub(elbow, shoulder));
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
  const cap: number = Math.max(
    Math.min(
      bideltoidBreadth / 2 - shoulder[0],
      own + DELTOID * biacromialBreadth,
    ),
    start,
    end,
  );
  // Along a hanging arm, where the acromion lies over the joint. The muscle keeps its place on the humerus of a raised one.
  const over: number = acromialHeight - shoulder[1];
  const level: number = Math.max(from, CAP * (humerus + over) - over);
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
    stations[armpit - 1] = { ...stations[armpit - 1]!, front: depth };
  }
  const arc = (way: number): AutoMovieVector3Tuple => {
    const up: number = way < level ? (level - way) / (level - from) : 0;
    const down: number = Math.min(1, Math.max(0, (way - level) / (to - level)));
    // Carry the depth of the starting point on the same parabola. At
    // the widest section both offsets level out in the humeral plane.
    return V.add(
      shoulder,
      V.combine([
        [way, along],
        [offset * up * up, front],
        [
          cap - (cap - start) * up * up - (cap - end) * down * down * (3 - 2 * down),
          outer,
        ],
      ]),
    );
  };
  const layOutside = (index: number): void => {
    const station: IHumanLimbForm.IStation = stations[index]!;
    const { place } = station;
    const way: number = AutoMovieGeometryIllinois.root((one) => frame.ahead(arc(one), place), from, to, LEVEL, SEARCHES)
      ?? (frame.ahead(arc(from), place) > 0 ? from : to);
    const { origin, side: inner, front: local } = frame(place);
    const outside: number = V.dot(inner, V.sub(origin, arc(way)));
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
  const first: number = placeOf(arc(from), [
    stations[armpit - 3]!.place + APART,
    stations[armpit]!.place - 2 * APART,
  ]);
  stations[armpit - 2] = { ...stations[armpit - 2]!, place: first };
  stations[armpit -
    1] =
    { ...stations[armpit - 1]!, place: placeOf(arc(level), [first + APART, stations[armpit]!.place - APART]) };
  for (let i: number = armpit - 2; i < middle; ++i) layOutside(i);
  const half = ridge?.half ?? (neckCircumference === undefined ? undefined : neckCircumference / (2 * Math.PI));
  if (sideNeckPointHeight === undefined || sideNeckPointHeight <= acromialHeight || half === undefined)
    return { ...form, stations };

  // Read the same side of the standing trunk for both humeri. Between
  // measured planes the chord remains within their two depths.
  const depthAt = (up: number): number => {
    const depths = ridge?.depths;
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
  for (let i: number = 0; i < armpit - 2; ++i) {
    const { place }: IHumanLimbForm.IStation = stations[i]!;
    const { origin, side: inner } = frame(place);
    const rise: number = AutoMovieGeometryIllinois.root((one) => frame.ahead(lineAt(one), place), 0, 1, LEVEL, SEARCHES)
      ?? (frame.ahead(lineAt(0), place) < 0 ? 0 : 1);
    // The tape changes the radius and the deltoid can stand past the
    // bare ellipse. Apply the limit to the fitted skin in fitHumanLimb.
    stations[i] = { ...stations[i]!, ceiling: -V.dot(inner, V.sub(lineAt(rise), origin)) };
  }
  return { ...form, stations };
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
  | "sideNeckPointHeight" | "neckCircumference" | "cervicaleForward" | "sex">>;
