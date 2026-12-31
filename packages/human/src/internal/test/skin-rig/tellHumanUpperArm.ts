/**
 * Print the four outlines of the drawn left arm of a test person from the armpit to the forearm, in millimetres from the
 * bone and square to it, as the form states them and with other numbers of it.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanUpperArm.ts averageMan 6.ratio=1.3,biceps.above=0.4`
 * from packages/human. A number names a station of the form and a word a swelling, each with its field. `--turns` before the person prints how
 * the skin turns round the bend of the elbow.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import type { IHumanLimbForm } from "../../profile-loft/limb/IHumanLimbForm";
import type { IHumanLimbTube } from "../../profile-loft/limb/IHumanLimbTube";
import { layHumanShoulder } from "../../profile-loft/limb/layHumanShoulder";
import { prepareHumanLimbTube } from "../../profile-loft/limb/prepareHumanLimbTube";
import { tapeHumanAcross } from "../../profile-loft/limb/tapeHumanAcross";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { cutHumanArmRows } from "./cutHumanArmRows";
import { changeHumanArmForm } from "./changeHumanArmForm";
/** Places in bones: 1 is the shoulder, 2 the elbow and 3 the wrist. */
const PLACES: readonly number[] = Array.from({ length: 27 }, (_, i) => Math.round(100 * (1.2 + 0.05 * i)) / 100);
const WAYS = ["outside", "inside", "front", "back"] as const;

function tell(name: string, variants: readonly string[]): void {
  const { params } = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE];
  const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
  console.log(`${name}, ${PLACES.map((place) => place.toFixed(2)).join(" ")}`);
  for (const variant of ["", ...variants]) {
    const form: IHumanLimbForm = layHumanShoulder(changeHumanArmForm(variant), bones, body);
    const lost: string[] = [];
    const tube: IHumanLimbTube = prepareHumanLimbTube(form, bones, [0, 0, 1], body, (measure, place, asked, drawn) =>
      lost.push(`${measure} at ${place.toFixed(2)} ${drawn.toFixed(1)} for ${asked.toFixed(1)}`), undefined, true);
    const rows: AutoMovieVector3Tuple[][] = Array.from({ length: 170 }, (_, i) => Array.from({ length: 60 }, (_, turn) => tube.at(0.95 + 0.01 * i, 6 * turn)));
    const cuts: readonly (readonly number[])[] = PLACES.map((place) => {
      const bone: number = Math.floor(place + 1e-9);
      const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(bones[bone + 1]!, bones[bone]!);
      const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(way)!;
      const centre: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(bones[bone]!, AutoMovieGeometrySolidVector.scale(way, place - bone));
      const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub([0, 0, 1], AutoMovieGeometrySolidVector.scale(axis, axis[2])))!;
      const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, front);
      const cut: AutoMovieVector3Tuple[] = cutHumanArmRows(rows, centre, axis).map((point) => AutoMovieGeometrySolidVector.sub(point, centre));
      return ([[side, -1], [side, 1], [front, 1], [front, -1]] as const).map(([to, sign]) => Math.max(...cut.map((point) => sign * AutoMovieGeometrySolidVector.dot(point, to))));
    });
    const armpit: number = 1 + (bones[1]![1] - body.axillaHeight) / AutoMovieGeometrySolidVector.distance(bones[1]!, bones[2]!);
    console.log(`${variant || "as stated"}, axillary ${tapeHumanAcross(tube, bones, armpit)?.toFixed(1) ?? "missing"} for ${body.axillaryArmCircumference.toFixed(1)}, upper arm ${tapeHumanAcross(tube, bones, 1.5)?.toFixed(1) ?? "missing"} for ${body.upperArmCircumference.toFixed(1)}${lost.length ? `, not met: ${lost.join(", ")}` : ""}`);
    WAYS.forEach((way, i) => console.log(`  ${way}: ${cuts.map((sizes) => sizes[i]!.toFixed(1)).join(" ")}`));
    console.log(`  breadth: ${cuts.map((sizes) => (sizes[0]! + sizes[1]!).toFixed(1)).join(" ")}`);
    console.log(`  forearm ${body.forearmCircumference.toFixed(1)}, girth from 2.10 by 0.02: ${Array.from({ length: 11 }, (_, i) => tapeHumanAcross(tube, bones, 2.1 + 0.02 * i)?.toFixed(1) ?? "missing").join(" ")}`);
  }
}

/**
 * How the skin leans towards the front against the forearm from one row to the next round the elbow, in degrees in the plane in which the joint
 * bends: along the front, the back and the outer side. The sharpest turn between two rows stands behind.
 */
function tellTurns(name: string, variants: readonly string[]): void {
  const { params } = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE];
  const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
  const places: readonly number[] = Array.from({ length: 21 }, (_, i) => 1.6 + 0.04 * i);
  const [upper, lower]: AutoMovieVector3Tuple[] = [AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(bones[2]!, bones[1]!))!, AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(bones[3]!, bones[2]!))!];
  const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.scale(lower!, AutoMovieGeometrySolidVector.dot(upper!, lower!)), upper!))!;
  const lean = (way: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(way, ahead), AutoMovieGeometrySolidVector.dot(way, lower!)) * 180 / Math.PI;
  console.log(`${name}, humerus ${lean(upper!).toFixed(1)}, rows from ${places.map((place) => place.toFixed(2)).join(" ")}`);
  for (const variant of ["", ...variants]) {
    const tube: IHumanLimbTube = prepareHumanLimbTube(layHumanShoulder(changeHumanArmForm(variant), bones, body), bones, [0, 0, 1], body, () => undefined, undefined, true);
    console.log(variant || "as stated");
    for (const [line, turn] of [["front", 90], ["back", 270], ["outside", 180]] as const) {
      const skin: AutoMovieVector3Tuple[] = places.map((place) => tube.at(place, turn));
      const leans: number[] = skin.slice(1).map((point, i) => lean(AutoMovieGeometrySolidVector.sub(point, skin[i]!)));
      const sharpest: number = leans.slice(1).reduce((far, one, i) => (Math.abs(one - leans[i]!) > Math.abs(far) ? one - leans[i]! : far), 0);
      console.log(`  ${line}: ${leans.map((one) => one.toFixed(0)).join(" ")}, sharpest turn ${sharpest.toFixed(1)}`);
    }
  }
}

const [person, ...others] = process.argv.slice(2);
if (person === "--turns") tellTurns(others[0]!, others.slice(1));
else tell(person!, others);
