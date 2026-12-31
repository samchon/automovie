import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanEarPlate } from "@automovie/interface";
import { beforeAll, test } from "vitest";

import { AutoMovieHumanParameters } from "../../../generation/anatomy/AutoMovieHumanParameters";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { applyHumanEarPlate } from "./applyHumanEarPlate";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanFace } from "./drawHumanFace";
import { layHumanFace } from "./layHumanFace";
import { shapeHumanEar } from "./shapeHumanEar";

const PLATES: readonly IAutoMovieHumanEarPlate[] = [
  { length: 18, rootWidth: 64, taper: 1, sweep: 0, droop: 0, tipCurvature: 0 },
  { length: 68, rootWidth: 60, taper: 0.4, sweep: 12, droop: -18, tipCurvature: 0.6 },
  { length: 82, rootWidth: 55, taper: 0.8, sweep: 27, droop: 39, tipCurvature: 0.25 },
  { length: 110, rootWidth: 33, taper: 0.1, sweep: 50, droop: 69, tipCurvature: 1 },
];

// Subtracting metre-scale positions and projecting back onto millimetre axes.
const ROUND_OFF_MM: number = 1e-9;
// The root meets the head to a thousandth of the finest cell of the skin, which is a millimetre.
const MET_MM: number = 1e-3;

type Name = "smallWoman" | "largeMan";

// An inclined test plane needs only the measured ear. The two
// full-head comparisons use the same unmodified reference, while
// the authored right ear gets an independent drawing.
function reference(name: Name) {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, measures);
  const prepare = () => {
    const joints = humanCanonicalJointsOf(params);
    const neck = layHumanTestNeck(joints, measures, identity);
    const { head, landmarks } = layHumanFace(joints, measures, identity, neck, []);
    const ear = shapeHumanEar(head, identity.earPair.left);
    return { joints, neck, head, landmarks, ear };
  };
  let original: ReturnType<typeof prepare> | undefined;
  const face = () => {
    original ??= prepare();
    return original;
  };
  return { identity, measures, face };
}

let small: () => ReturnType<typeof reference>;
beforeAll(() => {
  let subject: ReturnType<typeof reference> | undefined;
  small = () => {
    subject ??= reference("smallWoman");
    return subject;
  };
  return () => { subject = undefined; };
});

test.each(["smallWoman", "largeMan"] as const)("ear plate keeps the tragion and couples the shell and hollow on %s", (name) => {
  const { face, identity } = name === "smallWoman" ? small() : reference(name);
  const { head, ear } = face();
  const [back, up] = ear.middle;
  const axis = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.sub(ear.place(point), head.tragion);
  const rear = axis([1, 0, 0]);
  const vertical = axis([0, 1, 0]);
  const normal = axis([0, 0, 1]);
  for (const plate of PLATES) {
    const shaped = applyHumanEarPlate(ear, plate);
    assert.deepEqual(shaped.place([0, 0, 0]), head.tragion);
    const origin = shaped.place([back, up, 0]);
    const tip = AutoMovieGeometrySolidVector.sub(shaped.place(shaped.edge(0.25)), origin);
    const root = AutoMovieGeometrySolidVector.sub(shaped.place(shaped.edge(0.5)), shaped.place(shaped.edge(0)));
    const planar = plate.length * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(plate.droop));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(vertical, root), plate.rootWidth, ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.norm(tip), plate.length, ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(vertical, tip), -plate.length * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(plate.droop)), ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(rear, tip), planar * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(plate.sweep)), ROUND_OFF_MM));
    assert.ok(nclose(AutoMovieGeometrySolidVector.dot(normal, tip), planar * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(plate.sweep)), ROUND_OFF_MM));
    const [end] = ear.edge(0.25);
    const span = (x: number): number => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(shaped.place([x, up + 1, 0]), shaped.place([x, up, 0])));
    assert.ok(nclose(span(end), span(back) * plate.taper, ROUND_OFF_MM));
    // The fitted head uses the same coordinates as the drawn root.
    const out = shaped.head(back, up);
    const join = shaped.place([back, up, out]);
    const apart = join[0] - head.side(join[1], join[2]);
    if (Math.abs(apart) >= MET_MM) {
      const samples: number[][] = [];
      const best = ear.head(back, up, (point) => {
        const placed = shaped.place(point);
        samples.push([point[2], head.side(placed[1], placed[2]) - placed[0]]);
        return placed;
      });
      assert.equal(best, out);
      assert.fail(JSON.stringify({ plate, join, apart, samples }));
    }
    // Both the hollow and the shell stay on their own side and within one head of the ear.
    for (const { rows } of Object.values(drawHumanEar(shaped)))
      for (const row of rows)
        for (const point of row) {
          assert.ok(point[0] > 0);
          assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, head.tragion)) < identity.height);
        }
  }
});

test("a plate meets the inclined side of the head at the root", (): void => {
  const measurements = small().identity.earPair.left;
  for (const slope of [0, 0.14, -0.06]) {
    let reads: number = 0;
    const side = (height: number, ahead: number): number => {
      ++reads;
      return 65 + slope * (height - 1500) + 0.001 * ahead * ahead;
    };
    const ear = shapeHumanEar({ tragion: [65, 1500, 0], side }, measurements);
    const shaped = applyHumanEarPlate(ear, PLATES[1]!);
    const [back, up] = ear.middle;
    reads = 0;
    const out = shaped.head(back, up);
    // The way along the angle of the plate and two secants. A search to a billionth of a millimetre reads the head once more.
    assert.ok(reads <= 4, `${slope}: ${reads} reads`);
    const [x, y, z] = shaped.place([back, up, out]);
    assert.ok(Math.abs(x - side(y, z)) < MET_MM, `${slope}: ${x - side(y, z)}`);
  }
});

test("the projection tests the last correction at a tangency", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const measurements = small().identity.earPair.left;
  const ear = shapeHumanEar({ tragion: [65, 1500, 0], side: () => 65 }, measurements,
    undefined, undefined, 0, (note) => notes.push(note));
  // The first step halves the remaining distance. For a quadratic
  // gap the next fractions are 1/3, 1/5, ... 1/89 and 1/144. Only
  // the last one brings this gap below the one at which the plate meets the head.
  const gap = 12000 * MET_MM;
  const reach = 2 * gap * measurements.breadth / ear.wide;
  let reads = 0;
  const out = ear.head(0, 10, ([, up, out]) => {
    ++reads;
    const remaining = 1 - out / reach;
    return [65 - gap * remaining * remaining, up, out];
  });
  assert.equal(reads, 11);
  assert.ok(Math.abs(reach - out) < reach / 100);
  assert.deepEqual(notes, []);
});

test("a plate parallel to the side reports the unresolved gap in millimetres", (): void => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const measurements = small().identity.earPair.left;
  const ear = shapeHumanEar({ tragion: [65, 1500, 0], side: () => 65 }, measurements,
    undefined, undefined, 0, (note) => notes.push(note));
  assert.equal(ear.head(0, 10, ([, up, out]) => [67, up, out]), 0);
  assert.deepEqual(notes, [{
    node: "ear", contract: "plate on the head",
    detail: "The closest projection at (0, 10) mm misses the head by 2 mm.",
  }]);
});

test("a face with one shaped ear keeps its landmarks and its other ear", (): void => {
  const { measures, identity, face: original } = small();
  const { joints, neck, head, landmarks, ear: plain } = original();
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const plate: IAutoMovieHumanEarPlate = PLATES[1]!;
  const face = drawHumanFace(joints, measures, identity, neck, notes, undefined, {
    right: { factory: "outline", revision: "1", reach: [1, 0.01, 1, 1], plate },
  });
  assert.deepEqual(face.landmarks, landmarks);
  const { left } = identity.earPair;
  const { ear, earHollow } = drawHumanEar(plain);
  assert.deepEqual(face.sketches.ear, { ...ear, half: left.breadth / 2 });
  assert.deepEqual(face.sketches.earHollow, earHollow);
  // The right drawing is still in the mirrored frame. Its tip lies as far out as the plate is long.
  const drawn = face.sketches["ear.right"]!;
  const reach = ({ rows }: Pick<typeof drawn, "rows">): number =>
    Math.max(...rows.flat().map((point) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, head.tragion))));
  assert.ok(reach(drawn) > reach(ear));
  assert.ok(face.sketches["earHollow.right"]);
  assert.deepEqual(notes.filter(({ contract }) => contract === "outline outside the concha").map(({ node }) => node), ["ear.right"]);
});

test("ear plate admission preserves valid sides and reports every invalid dimension", (): void => {
  const right = { factory: "outline", revision: "1", reach: [1, 1, 1, 1], plate: PLATES[1]! };
  const author = (plate: IAutoMovieHumanEarPlate) => ({
    ...createHumanParameterExample(),
    design: { parts: { ears: { left: { factory: "anatomical", revision: "1", plate }, right } } },
  });
  const pair = author(PLATES[2]!);
  const admitted = AutoMovieHumanParameters.admit(pair);
  assert.ok(admitted.success);
  assert.deepEqual(admitted.value.parameters.design, pair.design);
  assert.ok(Object.isFrozen(admitted.value.parameters.design?.parts?.ears?.left?.plate));
  assert.deepEqual(AutoMovieHumanParameters.restore(admitted.value.identity).value, admitted.value);
  const bad = { length: 0, rootWidth: -1, taper: -0.5, tipCurvature: 1.1, sweep: 90, droop: -90 };
  const partial = AutoMovieHumanParameters.admit(author(bad));
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map((error) => error.path),
    Object.keys(bad).map((key) => "$.design.parts.ears.left.plate." + key));
  assert.deepEqual(partial.value.parameters.design?.parts?.ears, { right });
});
