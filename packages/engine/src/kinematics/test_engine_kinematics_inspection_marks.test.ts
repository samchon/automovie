import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMark } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_inspection_marks(): void {
  const bodyBalance = AutoMovieEngineKinematics.prepareMarkAutoMovieBalance(
    "body",
  );
  const shortBalance = AutoMovieEngineKinematics.prepareMarkAutoMovieBalance(
    "b",
  );
  const at = { x: 1, y: 2, z: 3 };

  // 1.
  const marks: IAutoMovieMark[] =
    AutoMovieEngineKinematics.markAutoMovieRomOvershoot([
      { path: "a", at, overshoot: 0 },
      { path: "b", at, overshoot: 5 },
      { path: "c", at, overshoot: Infinity },
    ]);
  assert.deepEqual(marks.map((m: IAutoMovieMark): string => m.path), ["b/rom", "c/rom"], "paths");
  assert.deepEqual(
    marks[0],
    {
    path: "b/rom",
    kind: "rom",
    label: "range overshoot",
    color: 0x556b2f,
    shape: { type: "points", points: [1, 2, 3] },
    flagged: true,
    anchor: null,
},
    "mark",
  );

  // 2.
  for (const overshoot of [-1, -Number.MIN_VALUE])
    assert.ok(
      throwsError((): unknown => AutoMovieEngineKinematics.markAutoMovieRomOvershoot([
    { path: "a", at, overshoot },
]), "markAutoMovieRomOvershoot"),
      `${overshoot}`,
    );

  // 3.
  const support = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0.1, y: 0, z: 0.1 },
  ];
  const inside: IAutoMovieMark[] =
    bodyBalance({ x: 0.2, y: 1, z: 0.2 }, support);
  assert.deepEqual(
    [inside[0]!.path, inside[0]!.kind, inside[0]!.color, inside[0]!.flagged],
    ["body/com", "com", 0x6b8e23, false],
    "com",
  );
  const base = inside[1]!.shape;
  assert.ok(
    inside[1]!.path === "body/support" &&
    base.type === "polyline" &&
    base.closed === true &&
    base.points.length === 9,
    "base",
  );
  assert.deepEqual(bodyBalance({ x: 2, y: 1, z: 2 }, support)[0]!.flagged, true, "outside");

  // 4.
  assert.deepEqual(
    [
    shortBalance(at, support.slice(0, 1))[1]!.shape.type,
    shortBalance(at, support.slice(0, 2))[1]!.shape.type,
],
    ["points", "segments"],
    "one and two",
  );
  assert.ok(throwsError((): unknown => shortBalance(at, []), "no support point"), "none");
}
