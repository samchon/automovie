import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { reflectHumanJoints } from "../reflectHumanJoints";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { drawHumanArms } from "./drawHumanArms";
import { projectHumanWrist } from "./projectHumanWrist";
import { sketchHumanHand } from "./sketchHumanHand";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Way between two tapes, in millimetres. */
const STEP: number = 2;
/** Half a millimetre of tape is what the rows of a loft leave between them. */
const ROWS: number = 0.5;
/** Own: a tape that turns by more than this over one step meets an edge round the wrist, millimetres. */
const EDGE: number = 2;

test.each([0.874, 0.899])("an explicit palm retains the wrist tape and the oblique knuckle plane at %s", (knuckle) => {
  const params = HUMAN_TEST_PEOPLE.averageWoman.params;
  const body = humanBodyAnatomyResolve(params);
  const own = humanCanonicalJointsOf(params);
  const palm = {
    ...HUMAN_PALM_FORM,
    stations: HUMAN_PALM_FORM.stations.map((station) =>
      station.girth.handCircumference === 1 ? { ...station, place: knuckle } : station),
    reach: { ...HUMAN_PALM_FORM.reach, lean: { ...HUMAN_PALM_FORM.reach.lean!, to: knuckle } },
  };
  const drawing = { palm, fingers: {} };
  const { hands } = drawHumanArms({ body, hands: [{ own, drawing, fingers: {} }], separateArm: false });
  const { arm } = hands[0]!;
  const places = arm.places!;
  const first = places.find((place) => place > arm.profile!.reach.to)!;
  const index = (place: number) => places.findIndex((at) => Math.abs(at - first - (place - palm.reach.from)) < 1e-10);
  assert.ok(index(-0.103) > 0);
  assert.deepEqual(arm.palmStations, { wrist: places[index(-0.103)], knuckle: places[index(knuckle)] });
  const row = arm.rows[index(knuckle)]!;
  const direct = sketchHumanHand(own, body, [], {}, drawing).palm;
  const { origin, side, front } = direct.frame(knuckle);
  const normal = AutoMovieGeometrySolidVector.cross(side, front);
  for (const point of row) assert.ok(Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, origin), normal)) < 1e-8);
  assert.deepEqual(row[0], direct.at(knuckle, 0));
});

test.each(["averageWoman", "averageMan", "heavyMan", "smallWoman", "child"] as const)(
  "the arm of %s narrows to its wrist once and widens into the hand without an edge", (name): void => {
    const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
    const { point, normal } = HUMAN_MEASURE_PLANES.handCircumference({ joints });
    const knuckles = sketches.arm!.rows.find((row) => row.every((p) => Math.abs(AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(p, point), normal)) < 1e-8));
    assert.ok(knuckles, "missing row on the hand tape");
    assert.equal(knuckles.length, 42);
    const axis = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!))!;
    const back = AutoMovieGeometrySolidVector.cross(axis, normal);
    const tape = tapeHumanPoints(knuckles.map((p) => [AutoMovieGeometrySolidVector.dot(p, axis), AutoMovieGeometrySolidVector.dot(p, back)]));
    assert.ok(humanApproximation.size(tape, body.handCircumference), `${tape} for ${body.handCircumference}`);
    const wrist: AutoMovieVector3Tuple = joints.leftHand!;
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(wrist, joints.leftLowerArm!))!;
    const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(along, [0, 0, 1]))!;
    const front: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(side, along);
    const { rows } = sketches.arm!;
    const girths: number[] = Array.from({ length: 24 }, (_, i) => {
      const height: number = STEP * (i - 22);
      return tapeHumanPoints(rows.slice(1).flatMap((row, r) => row.flatMap((b, k): [number, number][] => {
        const a: AutoMovieVector3Tuple = rows[r]![k]!;
        const [low, high]: [number, number] = [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(a, wrist), along) - height, AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(b, wrist), along) - height];
        if (low < 0 === high < 0) return [];
        const point: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), low / (low - high)));
        return [[AutoMovieGeometrySolidVector.dot(point, side), AutoMovieGeometrySolidVector.dot(point, front)]];
      })));
    });
    const told: string = girths.map((girth, i) => `${STEP * (i - 22)}: ${girth.toFixed(1)}`).join(", ");
    const least: number = girths.indexOf(Math.min(...girths));
    assert.ok(humanApproximation.size(girths[least]!, body.wristCircumference), `${body.wristCircumference} for ${told}`);
    girths.slice(1).forEach((girth, i) => assert.ok((i < least ? girths[i]! - girth : girth - girths[i]!) > -ROWS, told));
    girths.slice(2).forEach((girth, i) => assert.ok(Math.abs(girth - 2 * girths[i + 1]! + girths[i]!) < EDGE, told));
  },
);

test("projectHumanWrist detects a shifted or unprojected palm column with an explicit finding", (): void => {
  const arm = {
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    placeOf: (point: AutoMovieVector3Tuple): number | null => (point[1] > 10 ? null : 0.9),
    bearing: (point: AutoMovieVector3Tuple): { readonly direction: number; readonly out: AutoMovieVector3Tuple } => ({
      direction: point[0],
      out: [1, 0, 0],
    }),
  };
  const normalRow: AutoMovieVector3Tuple[] = [[0, 0, 0], [90, 0, 0], [180, 0, 0], [270, 0, 0]];
  const shiftedRow: AutoMovieVector3Tuple[] = [[0, 0, 0], [115, 20, 0], [180, 0, 0], [270, 0, 0]];
  const okNotes: IAutoMovieConstructionDiagnostic[] = [];
  const ok = projectHumanWrist(arm, normalRow, 0.05, okNotes);
  assert.deepEqual(okNotes, []);
  assert.deepEqual(ok.turns, [0, 90, 180, 270]);
  const failNotes: IAutoMovieConstructionDiagnostic[] = [];
  const shifted = projectHumanWrist(arm, shiftedRow, 0.05, failNotes);
  assert.equal(failNotes.length, 1);
  assert.ok(failNotes[0]!.detail.includes("columns 1"));
  assert.notDeepEqual(shifted.turns, ok.turns);
});

test("unequal hands and a one-sided finger edit preserve the opposite arm and fingers", (): void => {
  const base = HUMAN_TEST_PEOPLE.averageWoman.params;
  const body = humanBodyAnatomyResolve(base);
  const hands = base.extremities!.hands!;
  const baseJoints = humanCanonicalJointsOf(base);
  const editedJoints = humanCanonicalJointsOf({
    ...base,
    body: { ...base.body, anatomy: body },
    extremities: {
      ...base.extremities,
      hands: {
        left: hands.left,
        right: { ...hands.right, handBreadth: hands.right.handBreadth + 6 },
      },
    },
  });
  const baseMirror = reflectHumanJoints(baseJoints) ?? baseJoints;
  const editedMirror = reflectHumanJoints(editedJoints)!;
  const baseline = drawHumanArms({
    body,
    separateArm: true,
    hands: [
      { own: baseJoints, fingers: {} },
      { own: baseMirror, fingers: {} },
    ],
  });
  const edited = drawHumanArms({
    body,
    separateArm: true,
    hands: [
      { own: editedJoints, fingers: {} },
      { own: editedMirror, fingers: { indexFingerGirth: 66 } },
    ],
  });
  for (const { arm } of [...baseline.hands, ...edited.hands]) {
    assert.ok(arm.profile);
    assert.equal(arm.wristBearings?.length, arm.rows[0]!.length);
    assert.ok(!Object.keys(arm).includes("profile"));
    assert.ok(arm.wristBearings!.every(Number.isFinite));
  }
  assert.deepEqual(edited.hands[0]!.arm, baseline.hands[0]!.arm);
  assert.deepEqual(edited.hands[0]!.digits.index, baseline.hands[0]!.digits.index);
  assert.deepEqual(edited.hands[0]!.digits.thumb, baseline.hands[0]!.digits.thumb);
  assert.notDeepEqual(edited.hands[1]!.arm.rows, baseline.hands[1]!.arm.rows);
  assert.notDeepEqual(edited.hands[1]!.digits.index!.rows, baseline.hands[1]!.digits.index!.rows);
});
