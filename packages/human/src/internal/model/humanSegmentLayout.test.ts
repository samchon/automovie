import type { AutoMovieHumanJointName, IAutoMovieHumanBindBone, IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBindFindings } from "./humanBindFindings";
import { humanHumanoid } from "./humanHumanoid";
import { humanJointTable } from "./humanJointTable";
import { humanPolygonBind } from "./humanPolygonBind";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { registeredPaths } from "./registeredPaths";

test("arm edits move the shared bind, polygon and rigid pivots before any surface construction", () => {
  const baseline = arm(0.25, 0.25);
  for (const [upper, lower] of [[0.375, 0.25], [0.25, 0.375]] as const) {
    const edited = arm(upper, lower);
    assert.deepEqual(edited.controls, baseline.controls);
    assert.deepEqual(edited.layout.map(({ bone, parent }) => [bone, parent]),
      baseline.layout.map(({ bone, parent }) => [bone, parent]));
    assert.deepEqual(edited.layout.slice(0, 4), baseline.layout.slice(0, 4));
    assert.equal(edited.layout[4]!.origin.x, 0.25 + upper);
    assert.equal(edited.layout[5]!.origin.x, 0.25 + upper + lower);
  }
});

function arm(upper: number, lower: number) {
  const elbow = 0.25 + upper;
  const wrist = elbow + lower;
  const stations: [AutoMovieHumanJointName, number, number][] = [
    ["hips", 0, 1], ["spine", 0, 1.125], ["chest", 0, 1.25],
    ["leftShoulder", 0.125, 1.25], ["leftScapula", 0.25, 1.25],
    ["leftUpperArm", 0.25, 1.25], ["leftLowerArm", elbow, 1.25], ["leftHand", wrist, 1.25],
  ];
  const selected = new Set(stations.map(([joint]) => joint));
  stations.push(["neck", 0, 1.5], ["leftMiddleProximal", wrist + 0.125, 1.25]);
  const rows = stations.map(([joint, x, y]): IAutoMovieHumanInput.IObservation => ({
    joint, source: "synthetic", posture: "T", frame: "left-up-forward-m",
    center: { x, y, z: 0 }, transverse: { x: 0, y: 0, z: 1 },
    radius: 0.03, section: { breadth: 0.25, depth: 0.125 }, wristRadius: 0.025,
  }));
  const rig = registeredPaths(rows, "T", selected);
  const native = registeredPaths(rows.map((row) => ({
    ...row, posture: "bind", frame: "forward-up-left-mm",
    center: { x: 0, y: row.center.y * 1000, z: row.center.x * 1000 },
    transverse: { x: 1, y: 0, z: 0 },
  })), "bind", selected);
  assert.ok(rig.success && native.success);
  assert.equal(native.value.bones.length, 0);
  assert.deepEqual(native.value.centerlines, rig.value.centerlines);
  assert.deepEqual(humanBindFindings({ skeleton: rig.value, bind: native.value.centerlines }), []);
  const drawing = humanPolygonBind(rig.value, rows);
  assert.ok(drawing.success);
  const body = humanHumanoid(rig.value, "arm");
  const layout = humanSegmentLayout(body);
  assert.equal(layout.length, 6);
  for (const { bone, origin } of layout) {
    const projected: IAutoMovieHumanBindBone = drawing.value.find((row) => row.bone === bone)!;
    assert.deepEqual(projected.position, [origin.z, origin.y, origin.x]);
  }
  assert.equal(rig.value.bones.find(({ bone }) => bone === "leftUpperArm")!.length, upper);
  assert.equal(rig.value.bones.find(({ bone }) => bone === "leftLowerArm")!.length, lower);
  assert.equal(body.skeleton.bones.find(({ bone }) => bone === "leftUpperArm")!.rest.translation.x, 0.125);
  assert.equal(body.skeleton.bones.find(({ bone }) => bone === "leftLowerArm")!.rest.translation.x, upper);
  assert.equal(body.skeleton.bones.find(({ bone }) => bone === "leftHand")!.rest.translation.x, lower);
  return { controls: humanJointTable(rig.value), layout };
}
