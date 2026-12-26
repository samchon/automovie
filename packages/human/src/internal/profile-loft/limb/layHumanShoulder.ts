import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import { frameHumanLimb } from "./frameHumanLimb";

/** The arm's front axis starts straight ahead. */
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
/** Two sections lie at least this far apart, in bones. Nearer ones would turn a small difference between them into a fold. */
const APART: number = 0.05;
/** The armpit stays between the head of the humerus and the middle of the upper arm. */
const ARMPIT: readonly [number, number] = [1.06, 1.36];
/**
 * The deltoid moves the outer side of the arm at most this share of the breadth over the acromia
 * farther out than half the breadth of its section. ESTIMATE: 9 mm on the average man of
 * ANSUR 1988, 397 mm broad. The average woman has 4.
 */
const DELTOID: number = 0.023;
/** A place is found to this distance of its section, in millimetres. */
const LEVEL: number = 1e-3;
const SEARCHES: number = 40;

type IMeasures = Partial<Pick<IAutoMovieHumanBodyMeasures,
  "axillaHeight" | "acromialHeight" | "biacromialBreadth" | "bideltoidBreadth" | "axillaryArmCircumference" | "upperArmCircumference"
  | "sideNeckPointHeight" | "neckCircumference" | "sex">>;

/**
 * Lay the root of the arm on the person's own shoulder.
 *
 * The outer line of the shoulder is one convex arc in the plane of the arm: from the acromion
 * over the deltoid to the middle of the upper arm, where the deltoid ends on its tuberosity.
 * Its farthest point stands out from the humerus as the breadth over the deltoids says. The
 * axillary girth is taken as far down the humerus as the armpit lies under the joint of a
 * hanging arm. That is how the person's heights are measured, wherever the arm is drawn.
 *
 * ESTIMATE: a parabola stands for the outline of the deltoid, and the skin lies on the acromion.
 * The breadth over the deltoids is taken seated with relaxed upper arms. No source tells how it
 * changes with a raised arm, so the deltoid keeps its thickness over the humerus. A broad trunk
 * pushes the relaxed arms aside, and the breadth then holds that way as well. The arm's own
 * axillary girth therefore limits what the breadth may say.
 *
 * The sections have the proportions of the person's sex, where a station states them.
 *
 * Before the joint the arm lies under the shoulder, whose upper line falls straight from the side of
 * the neck to the acromion. A thick arm stands out over that line nowhere.
 *
 * @param form Arm whose stations are, in turn, that over the joint, that of the axillary girth, one between and that of the upper arm's girth.
 * @param joints The clavicle's joint with the breastbone, the shoulder, the elbow and the wrist, in millimetres: left, up and forward.
 */
export function layHumanShoulder(form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], body: IMeasures): IHumanLimbForm {
  const armpit: number = form.stations.findIndex(({ girth }) => girth.axillaryArmCircumference === 1);
  const middle: number = form.stations.findIndex(({ girth }) => girth.upperArmCircumference === 1);
  if (armpit < 2 || middle !== armpit + 2) return form;
  const [, shoulder, elbow] = joints as readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const frame: ReturnType<typeof frameHumanLimb> = frameHumanLimb(joints, AHEAD);
  // Half way down the bone the sections stand square to it. The side axis of a limb that runs down points to the body.
  const { along, side }: ReturnType<typeof frame> = frame(1.5);
  const outer: AutoMovieVector3Tuple = V.scale(side, -1);
  const placeOf = (point: AutoMovieVector3Tuple, [from, to]: readonly [number, number]): number =>
    AutoMovieGeometryIllinois.root((place) => frame.ahead(point, place), from, to, LEVEL, SEARCHES)
      ?? (frame.ahead(point, from) < 0 ? from : to);
  const stations: IHumanLimbForm.IStation[] = form.stations.map(({ sex, ...station }) =>
    ({ ...station, ratio: station.ratio * (sex && body.sex ? sex[body.sex] : 1) }));
  const upper: IHumanLimbForm.IStation = stations[middle]!;
  if (body.axillaHeight !== undefined) {
    const place: number = placeOf(V.add(shoulder, V.scale(along, shoulder[1] - body.axillaHeight)), ARMPIT);
    stations[armpit] = { ...stations[armpit]!, place };
    stations[armpit + 1] = { ...stations[armpit + 1]!, place: (place + upper.place) / 2 };
  }
  const { acromialHeight, biacromialBreadth, bideltoidBreadth, axillaryArmCircumference, upperArmCircumference, sideNeckPointHeight, neckCircumference } = body;
  if (acromialHeight === undefined || biacromialBreadth === undefined || bideltoidBreadth === undefined
    || axillaryArmCircumference === undefined || upperArmCircumference === undefined) return { ...form, stations };

  const acromion: AutoMovieVector3Tuple = V.sub([biacromialBreadth / 2, acromialHeight, shoulder[2]], shoulder);
  /** Both ends of the arc, along the humerus from its joint and out from it. */
  const [from, start]: [number, number] = [V.dot(acromion, along), V.dot(acromion, outer)];
  const to: number = (upper.place - 1) * V.norm(V.sub(elbow, shoulder));
  const end: number = upperArmCircumference / (2 * Math.PI) * (2 / (1 + upper.ratio) - upper.side);
  const own: number = axillaryArmCircumference / (2 * Math.PI) * 2 / (1 + stations[armpit]!.ratio);
  const cap: number = Math.max(Math.min(bideltoidBreadth / 2 - shoulder[0], own + DELTOID * biacromialBreadth), start, end);
  const [before, after]: [number, number] = [Math.sqrt(cap - start), Math.sqrt(cap - end)];
  const arc = (way: number): AutoMovieVector3Tuple => {
    const off: number = (way - from) / (to - from) * (before + after) - before;
    return V.add(shoulder, V.combine([[way, along], [cap - off * off, outer]]));
  };
  const outside = (place: number): number => {
    const way: number = AutoMovieGeometryIllinois.root((one) => frame.ahead(arc(one), place), from, to, LEVEL, SEARCHES)
      ?? (frame.ahead(arc(from), place) > 0 ? from : to);
    const { origin, side: inner } = frame(place);
    return V.dot(inner, V.sub(origin, arc(way)));
  };
  const first: number = placeOf(arc(from), [stations[armpit - 2]!.place + APART, stations[armpit]!.place - APART]);
  stations[armpit - 1] = { ...stations[armpit - 1]!, place: first };
  for (let i: number = armpit - 1; i < middle; ++i) stations[i] = { ...stations[i]!, outside: outside(stations[i]!.place) };
  if (sideNeckPointHeight === undefined || neckCircumference === undefined) return { ...form, stations };

  /** Upwards from the line between the acromion and the side of the neck. */
  const above: AutoMovieVector3Tuple = [sideNeckPointHeight - acromialHeight, biacromialBreadth / 2 - neckCircumference / (2 * Math.PI), 0];
  for (let i: number = 0; i < armpit - 1; ++i) {
    const { place, girth, ratio, side: aside }: IHumanLimbForm.IStation = stations[i]!;
    const { origin, side: inner } = frame(place);
    const line: number = V.dot(above, V.sub(V.add(shoulder, acromion), origin)) / -V.dot(above, inner);
    const radius: number = (girth.axillaryArmCircumference ?? 0) * axillaryArmCircumference / (2 * Math.PI);
    if (radius * (2 / (1 + ratio) - aside) > line) stations[i] = { ...stations[i]!, outside: line };
  }
  return { ...form, stations };
}
