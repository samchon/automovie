/**
 * Print the drawn left arm of test people, section by section across its bones, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanArm.ts averageWoman averageMan`
 * from packages/human. A place counts bones: 1 is the shoulder, 2 the elbow and 3 the wrist. The four ways out are
 * those of the skin from the bone.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_ARM_FORM } from "../../profile-loft/limb/HUMAN_ARM_FORM";
import type { IHumanGirths } from "../../profile-loft/limb/IHumanGirths";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import { layHumanShoulder } from "../../profile-loft/limb/layHumanShoulder";
import { prepareHumanLimbTube } from "../../profile-loft/limb/prepareHumanLimbTube";
import { tapeHumanAcross } from "../../profile-loft/limb/tapeHumanAcross";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { cutHumanArmRows } from "./cutHumanArmRows";
import { drawHumanTestBody } from "./drawHumanTestBody";

/** Part of a bone between two sections. */
const STEP: number = 0.05;

function tell(name: string): void {
  const { joints, body, sketches, notes, ridge } = drawHumanTestBody(HUMAN_CAST[name]?.parameters ?? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params);
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
  const axes: AutoMovieVector3Tuple[] = bones.slice(1).map((bone, i) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(bone, bones[i]!))!);
  const form: IHumanLimbForm = layHumanShoulder(HUMAN_ARM_FORM, bones, body, ridge);
  const lost: string[] = Object.entries(sketches).flatMap(([part, { rows }]) => {
    // A point on the measured person must fit inside a span of two statures from the origin.
    const span: number = 2 * body.stature;
    const row: number = rows.findIndex((points) => points.some((point) =>
      point.filter((coordinate) => Math.abs(coordinate) <= span).length < 3));
    return row < 0 ? [] : [`${part} from row ${row} of ${rows.length}`];
  });
  console.log(`${name}: parts without a place for a point: ${lost.join(", ") || "none"}`);
  // The thumb's side of the hand, part by part before they are joined: way from the wrist to the knuckles, and way out.
  const hand: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints.leftMiddleProximal!, joints.leftHand!))!;
  const knuckles: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
  const thumbs: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(knuckles, AutoMovieGeometrySolidVector.scale(hand, AutoMovieGeometrySolidVector.dot(knuckles, hand))))!;
  for (const [way, axis] of [["to the thumb's side", thumbs], ["to the front of the body", [0, 0, 1]]] as const)
    for (const part of ["arm", "thumb"]) {
      const outs: Map<number, number> = new Map();
      for (const point of sketches[part]!.rows.flat()) {
        const off: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, joints.leftHand!);
        const along: number = 4 * Math.round(AutoMovieGeometrySolidVector.dot(off, hand) / 4);
        if (along >= -20 && along <= 64) outs.set(along, Math.max(outs.get(along) ?? -Infinity, AutoMovieGeometrySolidVector.dot(off, axis)));
      }
      console.log(`${part} ${way}: ${[...outs].sort(([a], [b]) => a - b).map(([along, out]) => `${along} ${out.toFixed(1)}`).join(", ")}`);
    }
  const bend = (i: number): string => (AutoMovieGeometryMath.acos(AutoMovieGeometrySolidVector.dot(axes[i]!, axes[i + 1]!)) * 180 / Math.PI).toFixed(1);
  console.log([
    `${name}: bends of ${bend(0)} degrees at the shoulder and ${bend(1)} at the elbow`,
    `axillary ${body.axillaryArmCircumference.toFixed(1)} at place ${(1 + (bones[1]![1] - body.axillaHeight) / AutoMovieGeometrySolidVector.distance(bones[1]!, bones[2]!)).toFixed(3)} of the hanging arm, upper arm ${body.upperArmCircumference.toFixed(1)}, elbow ${body.elbowCircumference.toFixed(1)}, forearm ${body.forearmCircumference.toFixed(1)}, wrist ${body.wristCircumference.toFixed(1)}, elbow bone ${body.elbowBreadth.toFixed(1)}`,
    ...notes.filter(({ node }) => node.startsWith("arm")).map(({ detail }) => `not met: ${detail}`),
    `laid in ${timeOf(form, bones, body)} ms, with every tape in its leaning section in ${timeOf({
      ...form, stations: form.stations.map(({ across: _, ...station }) => station) }, bones, body)} ms`,
    tapesOf(form, bones, body),
    "place: lean girth breadth depth | outside inside front back",
  ].join("\n"));
  for (let place: number = 1.1; place < 2.98; place += place > 1.84 && place < 2.29 ? STEP / 2.5 : STEP) {
    const bone: number = Math.floor(place + 1e-9);
    const axis: AutoMovieVector3Tuple = axes[bone]!;
    const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(bones[bone]!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(bones[bone + 1]!, bones[bone]!), place - bone));
    const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub([0, 0, 1], AutoMovieGeometrySolidVector.scale(axis, axis[2])))!;
    const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, front);
    const cut: [number, number][] = cutHumanArmRows(sketches.arm!.rows, centre, axis).map((point) => [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, centre), side), AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, centre), front)]);
    const [across, along]: [number[], number[]] = [cut.map(([x]) => x), cut.map(([, y]) => y)];
    // The side axis of a left arm, which runs down, points to the body.
    const [outside, inside, ahead, behind]: number[] = [-Math.min(...across), Math.max(...across), Math.max(...along), -Math.min(...along)];
    const lean: number = Math.min(...sketches.arm!.rows.flatMap((row, i, rows): number[] => {
      const off = (one: readonly AutoMovieVector3Tuple[]): number => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.scale(one.reduce((sum, point) => AutoMovieGeometrySolidVector.add(sum, point)), 1 / one.length), centre), axis);
      return i > 0 && off(rows[i - 1]!) < 0 !== off(row) < 0 ? [leanOf(row, axis)] : [];
    }));
    console.log(`${place.toFixed(2)}: ${lean.toFixed(1)} ${[tapeHumanPoints(cut), outside! + inside!, ahead! + behind!].map((size) => size.toFixed(1)).join(" ")} | ${[outside, inside, ahead, behind].map((size) => size!.toFixed(1)).join(" ")}`);
  }
}

/** Tape square to the bone at each station of the person's own arm, against the one asked for, before the arm is drawn. */
function tapesOf(form: IHumanLimbForm, bones: readonly AutoMovieVector3Tuple[], body: IHumanGirths): string {
  const tube: ReturnType<typeof prepareHumanLimbTube> = prepareHumanLimbTube(form, bones, [0, 0, 1], body, undefined, undefined, true);
  return form.stations.filter(({ place }) => place > 1.05 && place < 2.98).map(({ place, girth }) => {
    const asked: number = Object.entries(girth).reduce((sum, [tape, share]) => sum + share * (body[tape as keyof IHumanGirths] as number), 0);
    return `at ${place.toFixed(3)} ${tapeHumanAcross(tube, bones, place)?.toFixed(1) ?? "missing"} for ${asked.toFixed(1)}`;
  }).join(", ");
}

/** Middle time of nine layings of the arm, in milliseconds. */
function timeOf(form: IHumanLimbForm, bones: readonly AutoMovieVector3Tuple[], body: IHumanGirths): string {
  const times: number[] = Array.from({ length: 9 }, () => {
    const start: number = performance.now();
    prepareHumanLimbTube(form, bones, [0, 0, 1], body, undefined, undefined, true);
    return performance.now() - start;
  });
  return times.sort((a, b) => a - b)[4]!.toFixed(2);
}

/** Degrees between the plane of a row and the one square to an axis. */
function leanOf(row: readonly AutoMovieVector3Tuple[], axis: AutoMovieVector3Tuple): number {
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(row.reduce<AutoMovieVector3Tuple>(
    (sum, point, i) => AutoMovieGeometrySolidVector.add(sum, AutoMovieGeometrySolidVector.cross(point, row[(i + 1) % row.length]!)), [0, 0, 0]))!;
  return AutoMovieGeometryMath.acos(Math.min(1, Math.abs(AutoMovieGeometrySolidVector.dot(normal, axis)))) * 180 / Math.PI;
}

for (const name of process.argv.slice(2)) tell(name);
