import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { humanCalibrationRig } from "../../model/humanCalibrationRig";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanCanonicalBindOf } from "../canonical-bind/humanCanonicalBindOf";
import { humanCanonicalBodyStations } from "./humanCanonicalBodyStations";

type Bone = Parameters<typeof humanCanonicalBodyStations>[0][number];

function prepareBind() {
  const bones = humanCanonicalBindOf(HUMAN_TEST_PEOPLE.averageWoman.params).bones;
  const point = ([x, y, z]: readonly number[]) => ({ x: x! / 1000, y: y! / 1000, z: z! / 1000 });
  const bind = bones.map(({ bone, parent, position, toward }): Bone => ({
    bone, parent, position: point(position), tip: point(toward),
    ...(bone === "leftFoot" || bone === "rightFoot" ? { heel: { y: 0 } } : {}),
  }));
  return { bones, bind };
}

let prepared: ReturnType<typeof prepareBind> | undefined;
function fixture(): ReturnType<typeof prepareBind> {
  prepared ??= prepareBind();
  return prepared;
}
afterAll(() => { prepared = undefined; });

test("the four fingers of both hands of the T-pose point along the arm, whatever spread the bound hand has", (): void => {
  const rig: ReturnType<typeof humanCalibrationRig> = humanCalibrationRig(fixture().bones, "test");
  assert.ok(rig.success);
  const fingers = rig.value.canonical.filter(({ joint }) => /(Index|Middle|Ring|Little)(Proximal|Intermediate|Distal)$/u.test(joint));
  assert.equal(fingers.length, 24);
  const off: string[] = fingers.flatMap(({ joint, center, toward }): string[] => {
    const along: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(toward!, center)), { x: joint.startsWith("left") ? 1 : -1, y: 0, z: 0 });
    return along > 1 - 1e-12 ? [] : [`${joint} by ${(AutoMovieGeometryMath.acos(along) * 180 / Math.PI).toFixed(1)} degrees`];
  });
  assert.deepEqual(off, []);
});

test.each([16, 32])("Build canonical body station subtrees once and check both heel inputs for %d siblings", (count): void => {
  const { bind } = fixture();
  const original = humanCanonicalBodyStations(bind);
  const pivot = bind.find(({ bone }) => bone === "leftLowerArm")!;
  let parents = 0;
  const extra = Array.from({ length: count }, (_, i): Bone => ({
    bone: "branch" + i,
    get parent() { ++parents; return pivot.bone; },
    position: pivot.position,
    tip: i % 2 ? null : pivot.tip,
  }));
  let visits = 0;
  const extended = [...bind, ...extra];
  const measured = extended.slice();
  extended.forEach((row, i) => Object.defineProperty(measured, i, { get() { ++visits; return row; } }));
  const placed = humanCanonicalBodyStations(measured);
  for (const { bone } of bind) {
    assert.deepEqual(placed.position.get(bone), original.position.get(bone));
    assert.deepEqual(placed.tip.get(bone), original.tip.get(bone));
    assert.deepEqual(placed.turnOf.get(bone), original.turnOf.get(bone));
  }
  for (const { bone, tip } of extra) {
    assert.deepEqual(placed.position.get(bone), original.position.get(pivot.bone));
    assert.deepEqual(placed.tip.get(bone), tip === null ? null : original.tip.get(pivot.bone));
    assert.deepEqual(placed.turnOf.get(bone), original.turnOf.get(pivot.bone));
  }
  assert.deepEqual([parents, visits], [count, extended.length]);
  assert.deepEqual(humanCanonicalBodyStations(bind), original);
});

test.each(["leftFoot", "rightFoot"])("the floor needs a heel on %s even with another heel elsewhere", (missing): void => {
  const { bind } = fixture();
  const without = bind.map((row): Bone => row.bone === missing
    ? { bone: row.bone, parent: row.parent, position: row.position, tip: row.tip }
    : row);
  const stray = (row: Bone): Bone =>
    row.bone === "leftHand" ? { ...row, heel: { y: -1 } } : row;
  assert.throws(() => humanCanonicalBodyStations(without), /both feet's heel points/);
  assert.throws(() => humanCanonicalBodyStations(without.map(stray)), /both feet's heel points/);
  assert.deepEqual(humanCanonicalBodyStations(bind.map(stray)), humanCanonicalBodyStations(bind));
});
