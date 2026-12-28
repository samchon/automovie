/**
 * Print level cuts through the left shoulder of a test person from the acromion down to the armpit: the back and the front of
 * the trunk alone, of the arm alone and of both joined, in millimetres before the joint of the shoulder.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanShoulderCuts.ts averageWoman`
 * from packages/human. The depth of a pit is read under a straight edge laid over the trunk and the arm. Behind one person
 * `3.front=-0.2,deltoidBack.width=50` prints the arm alone with other numbers of its form. `--tapes` before the names, also of the cast, prints
 * the axillary tape alone, round the drawn rows and round the skin of the tube with finer rows.
 */
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import { composeHumanSkin } from "../../profile-loft/composeHumanSkin";
import { keepHumanSkinParts } from "../../profile-loft/keepHumanSkinParts";
import type { IHumanLimbTube } from "../../profile-loft/limb/IHumanLimbTube";
import { joinHumanShoulders } from "../../profile-loft/limb/joinHumanShoulders";
import { layHumanShoulder } from "../../profile-loft/limb/layHumanShoulder";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { prepareHumanBodyDrawing } from "../../profile-loft/limb/prepareHumanBodyDrawing";
import { prepareHumanLimbTube } from "../../profile-loft/limb/prepareHumanLimbTube";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { changeHumanArmForm } from "./changeHumanArmForm";
import { cutHumanArmRows } from "./cutHumanArmRows";
import { drawHumanTestBody } from "./drawHumanTestBody";

type Line = readonly [from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple];
type Side = -1 | 1;

const STEP: number = 10;
/** Ways out from the middle of the body at which the skin is read. */
const COLUMNS: readonly number[] = Array.from({ length: 25 }, (_, i) => 60 + 7.5 * i);

function tell(name: string): void {
  const params: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[name]!.parameters;
  const { joints, body, sketches } = drawHumanTestBody(params);
  const [, up, ahead]: AutoMovieVector3Tuple = joints.leftUpperArm!;
  const { tree, mirror } = composeHumanSkin(keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, new Set(["trunk", "arm"]))!, sketches);
  const { mesh } = AutoMovieGeometryLoftAssembly.prepareNet(tree, mirror);
  const corner = (index: number): AutoMovieVector3Tuple => [mesh.positions[3 * index]!, mesh.positions[3 * index + 1]!, mesh.positions[3 * index + 2]!];
  const parts: Readonly<Record<string, readonly Line[]>> = {
    trunk: linesOf(sketches.trunk!.rows),
    arm: linesOf(sketches.arm!.rows),
    joined: Array.from({ length: mesh.indices.length }, (_, i): Line =>
      [corner(mesh.indices[i]!), corner(mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!)]),
  };
  console.log(`== ${name}, joint of the shoulder ${joints.leftUpperArm!.map((one) => one.toFixed(0)).join(" ")}, acromion ${(body.acromialHeight - up).toFixed(0)}, armpit ${(body.axillaHeight - up).toFixed(0)}`);
  console.log(`out: ${COLUMNS.map((column) => column.toFixed(0)).join(" ")}`);
  for (let height: number = Math.floor((body.acromialHeight - up) / STEP) * STEP; height >= body.axillaHeight - up; height -= STEP)
    for (const side of [-1, 1] as const)
      for (const [part, lines] of Object.entries(parts)) {
        const skin: (number | null)[] = readColumns(lines, up + height, ahead, side);
        const pit: string = part === "joined" ? `, ${tellPit(skin, side)}` : "";
        console.log(`${height} ${side < 0 ? "back" : "front"} ${part}: ${skin.map((one) => (one === null ? "-" : (one - ahead).toFixed(0))).join(" ")}${pit}`);
      }
}

/** The axillary tape round the drawn arm, before the trunk takes part and after each step that lays the arm on it. */
function tellTapes(name: string): void {
  const params: IAutoMovieHumanParameters = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[name]!.parameters;
  const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
  const trunk = layHumanTrunk(joints, body);
  const draw = prepareHumanBodyDrawing(body);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const { point, normal } = HUMAN_MEASURE_PLANES.axillaryArmCircumference({ joints }, body);
  const side: AutoMovieVector3Tuple = V.unit(V.cross(normal, [0, 0, 1]))!;
  const front: AutoMovieVector3Tuple = V.cross(side, normal);
  const tape = (rows: readonly (readonly AutoMovieVector3Tuple[])[]): string =>
    tapeHumanPoints(cutHumanArmRows(rows, point, normal).map((one) => [V.dot(one, side), V.dot(one, front)])).toFixed(1);
  const read = (tube: IHumanLimbTube): string => {
    const { rows, half, places } = draw.hand(tube, joints, {}).arm;
    const [seated] = joinHumanShoulders(trunk, [{ rows, joints, half }], body).arms as [typeof rows];
    // The skin of the tube itself, with a row at each hundredth of the bone.
    const fine = Array.from({ length: 60 }, (_, i) => rows[0]!.map((_, k) => tube.at(0.9 + 0.01 * i, (360 / rows[0]!.length) * k)));
    return `${[rows, seated, fine].map(tape).join(", ")}, rows at ${places!.filter((place) => place > 0.95 && place < 1.45).map((place) => place.toFixed(2)).join(" ")}`;
  };
  const alone: string = read(draw.arm(joints, []));
  const ridged: string = read(draw.arm(joints, notes, undefined, trunk.form.shoulder));
  console.log(`${name}: axillary ${body.axillaryArmCircumference.toFixed(1)}, drawn, seated and in fine rows ${ridged}; from a round neck ${alone}`);
  for (const { detail } of notes) console.log(`  ${detail}`);
}

/** Lines along and across the sections of a part. */
function linesOf(rows: readonly (readonly AutoMovieVector3Tuple[])[]): readonly Line[] {
  return rows.slice(1).flatMap((row, i) => row.flatMap((point, j): Line[] => [[rows[i]![j]!, point], [point, rows[i]![(j + 1) % row.length]!]]));
}

/** Farthest skin behind or before the joint at each column. */
function readColumns(lines: readonly Line[], height: number, ahead: number, side: Side): (number | null)[] {
  const points: (readonly [number, number])[] = lines.flatMap(([a, b]) => {
    if (a[1] < height === b[1] < height) return [];
    const share: number = (height - a[1]) / (b[1] - a[1]);
    return [[a[0] + share * (b[0] - a[0]), a[2] + share * (b[2] - a[2])] as const];
  });
  return COLUMNS.map((column) => {
    const near: number[] = points.filter(([out, deep]) => Math.abs(out - column) <= 4 && side * (deep - ahead) > 0).map(([, deep]) => side * deep);
    return near.length ? side * Math.max(...near) : null;
  });
}

/** Deepest place under a straight edge over the skin, and its sharpest turn over two columns to either side. */
function tellPit(skin: readonly (number | null)[], side: Side): string {
  let [sharpest, corner]: [number, number] = [0, 0];
  for (let i = 2; i + 2 < skin.length; ++i) {
    const [from, at, to] = [skin[i - 2], skin[i], skin[i + 2]];
    if (from == null || at == null || to == null) continue;
    const [first, last] = [[from, at], [at, to]].map(([a, b]) => AutoMovieGeometryMath.atan2(side * (b! - a!), COLUMNS[2]! - COLUMNS[0]!) * 180 / Math.PI) as [number, number];
    if (Math.abs(last - first) > Math.abs(sharpest)) [sharpest, corner] = [last - first, COLUMNS[i]!];
  }
  let [deepest, at]: [number, number] = [0, 0];
  const points: (readonly [number, number])[] = skin.flatMap((one, i) => (one === null ? [] : [[COLUMNS[i]!, side * one] as const]));
  for (const [out, deep] of points)
    for (const [from, start] of points)
      for (const [to, end] of points) {
        if (from >= out || to <= out) continue;
        const under: number = start + (end - start) * (out - from) / (to - from) - deep;
        if (under > deepest) [deepest, at] = [under, out];
      }
  return `pit ${deepest.toFixed(1)} at ${at.toFixed(0)}, turn ${sharpest.toFixed(0)} at ${corner.toFixed(0)}`;
}

/** The arm alone at each second level, as the form states it and with other numbers of it. */
function compare(name: string, variants: readonly string[]): void {
  const { params } = HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE];
  const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
  const bones: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
  const [, up, ahead]: AutoMovieVector3Tuple = bones[1]!;
  console.log(`== ${name}, out: ${COLUMNS.slice(4).map((column) => column.toFixed(0)).join(" ")}`);
  for (const variant of ["", ...variants]) {
    const tube: IHumanLimbTube = prepareHumanLimbTube(layHumanShoulder(changeHumanArmForm(variant), bones, body), bones, [0, 0, 1], body, () => undefined, undefined, true);
    const lines: readonly Line[] = linesOf(Array.from({ length: 80 }, (_, i) => Array.from({ length: 60 }, (_, turn) => tube.at(0.5 + 0.0125 * i, 6 * turn))));
    console.log(variant || "as stated");
    for (const side of [-1, 1] as const) for (const height of [30, 10, -10, -30, -50, -70])
      console.log(`  ${height} ${side < 0 ? "back" : "front"}: ${readColumns(lines, up + height, ahead, side).slice(4).map((one) => (one === null ? "-" : (one - ahead).toFixed(0))).join(" ")}`);
  }
}

const [first, ...others] = process.argv.slice(2);
if (first === "--tapes") others.forEach(tellTapes);
else if (others.some((other) => other.includes("="))) compare(first!, others);
else for (const name of [first!, ...others]) tell(name);
