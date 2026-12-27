import assert from "node:assert/strict";

import type { IAutoMovieHumanInput, IAutoMovieHumanSharedSkeleton } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_MEASURES } from "./HUMAN_MEASURES";
import type { HumanMeasureOf } from "./HumanMeasureOf";
import { humanAnthropometry } from "./humanAnthropometry";
import { humanBindFindings } from "./humanBindFindings";
import { humanBodyMeasure } from "./humanBodyMeasure";
import { humanBranches } from "./humanBranches";
import { humanCenterline } from "./humanCenterline";
import { humanMeasurePlaces } from "./humanMeasurePlaces";
import { humanResult } from "./humanResult";
import { humanMotionMeasure } from "./humanMotionMeasure";
import { humanBindPaths } from "./humanBindPaths";
import { humanObservedSkeleton } from "./humanObservedSkeleton";
import { humanRigObservations } from "./humanRigObservations";

test("a bend bisects unit directions and transports the initial transverse", (): void => {
  const points: Parameters<typeof humanCenterline>[0] = [
    { id: "a", position: { x: 0, y: 0, z: 0 }, joints: [] },
    { id: "b", position: { x: 2, y: 0, z: 0 }, joints: [] },
    { id: "c", position: { x: 2, y: 1, z: 0 }, joints: [] },
  ];
  const stations: ReturnType<typeof humanCenterline> = humanCenterline(points, { x: 0, y: 1, z: 0 });
  assert.ok(stations);
  assert.equal(stations[1]!.tangent.x, stations[1]!.tangent.y);
  assert.deepEqual(stations[2]!.transverse, { x: -1, y: 0, z: 0 });
  assert.equal(humanCenterline([points[0]!, points[1]!, points[0]!], { x: 0, y: 1, z: 0 }), null);
  assert.equal(humanCenterline(points, { x: 1, y: 0, z: 0 }), null);
});

test("T landmarks preserve units, parent order and coincident control identities", (): void => {
  const observations: IAutoMovieHumanInput.IObservation[] = [];
  let height: number = 1000;
  humanBranches((_region, _side, _parent, groups): void => {
    for (const group of groups) {
      for (const joint of group)
        observations.push({
          joint, source: "synthetic", posture: "T", frame: "forward-up-left-mm",
          center: { x: 100, y: height, z: 200 },
          transverse: { x: 0, y: 0, z: 1 },
          toward: { x: 100, y: height + 10, z: 200 },
        });
      height += 10;
    }
  });
  const result: ReturnType<typeof humanObservedSkeleton> = humanObservedSkeleton(observations);
  assert.ok(result.success);
  const unknown = humanObservedSkeleton([
    { ...observations[0]!, frame: "unknown" as IAutoMovieHumanInput.IObservation["frame"] },
    ...observations.slice(1),
  ]);
  assert.ok(!unknown.success && unknown.errors.some((finding) => finding.reason.includes("Unknown observation frame")));
  const mixed: IAutoMovieHumanInput.IObservation[] = observations.flatMap(
    (item: IAutoMovieHumanInput.IObservation): IAutoMovieHumanInput.IObservation[] =>
      [{ ...item, radius: 20 }, { ...item, posture: "bind" }],
  );
  assert.deepEqual(humanRigObservations(mixed, "T"), observations);
  const bind: ReturnType<typeof humanBindPaths> = humanBindPaths(humanRigObservations(mixed, "bind"));
  assert.ok(bind.success);
  assert.deepEqual(bind.value, result.value.centerlines);
  assert.deepEqual(humanBindFindings({ skeleton: result.value, bind: [...bind.value].reverse() }), []);
  assert.equal(humanBindFindings({ skeleton: result.value, bind: bind.value.slice(1) }).length, 1);
  assert.equal(humanBindFindings({ skeleton: result.value, bind: [...bind.value, bind.value[0]!] }).length, 1);
  assert.equal(humanBindPaths(humanRigObservations(mixed.slice(2), "bind")).success, false);
  const seen: Set<string> = new Set();
  for (const bone of result.value.bones) {
    assert.ok(bone.parent === null || seen.has(bone.parent));
    assert.ok(!seen.has(bone.bone));
    seen.add(bone.bone);
  }
  assert.equal(seen.size, observations.length);
  assert.deepEqual(result.value.bones[0]!.rest.translation, { x: 0.2, y: 1, z: 0.1 });
  const arm: IAutoMovieHumanSharedSkeleton.IBone | undefined = result.value.bones.find(
    (bone: IAutoMovieHumanSharedSkeleton.IBone): boolean => bone.bone === "leftUpperArm",
  );
  assert.equal(arm?.parent, "leftScapula");
  assert.deepEqual(arm.rest.translation, { x: 0, y: 0, z: 0 });
  assert.equal(humanObservedSkeleton(observations.slice(1)).success, false);
  assert.equal(humanObservedSkeleton([...observations, observations[0]!]).success, false);
  const anatomy: ReturnType<typeof humanAnthropometry> = humanAnthropometry({
    stature: 1800, neckCircumference: 370, chestDepth: 200, chestBreadth: 320, axillaryArmCircumference: 300,
    forearmCircumference: 240, thighCircumference: 520, calfCircumference: 360,
  });
  assert.ok(anatomy.success);
  const dimensions = {
    hands: {
      left: { handLength: 190, handBreadth: 82, palmLength: 100, thumbLength: 60 },
      right: { handLength: 180, handBreadth: 78, palmLength: 95, thumbLength: 58 },
    },
    feet: {
      left: { footLength: 255, footBreadth: 100, ankleHeight: 70 },
      right: { footLength: 245, footBreadth: 90, ankleHeight: 65 },
    },
  };
  const measured: ReturnType<typeof humanMotionMeasure> = humanMotionMeasure(
    result.value, anatomy.value, { type: "bmi", ageYears: 31, bmi: 20 }, dimensions, 550,
  );
  const direct = humanMotionMeasure(result.value, anatomy.value, undefined, dimensions, 550, 70);
  assert.ok(direct.success);
  assert.equal(direct.value.mass, 70);
  const missing = humanMotionMeasure(
    result.value, anatomy.value, { type: "mass", ageYears: 31, massKg: 72 },
    { feet: dimensions.feet }, 550, 70,
  );
  const located = humanResult("human.measure", missing);
  assert.ok(!located.success && located.errors.length > 0);
  assert.deepEqual(located.warnings?.map(({ severity, segments }) => [severity, segments]), [
    ["warning", ["massKg"]],
    ["warning", ["parameters", "extremities", "hands", "left", "handBreadth"]],
    ["warning", ["parameters", "extremities", "hands", "right", "handBreadth"]],
  ]);
  assert.deepEqual(located.errors.map(({ severity, segments, expected }) => [severity, segments, expected]),
    [["error", ["parameters", "extremities", "hands"], "handBreadth"]]);
  for (const mass of [0, -1])
    assert.equal(humanMotionMeasure(result.value, anatomy.value, undefined, dimensions, 550, mass).success, false);
  // A stated weight counts before a prior that differs, and the difference is named.
  for (const [prior, told] of [
    [{ type: "mass", ageYears: 31, massKg: 72 }, 1], [{ type: "bmi", ageYears: 31, bmi: 20 }, 1],
    [{ type: "mass", ageYears: 31, massKg: 70 }, 0],
  ] as const) {
    const both = humanMotionMeasure(result.value, anatomy.value, prior, dimensions, 550, 70);
    assert.ok(both.success);
    assert.equal(both.value.mass, 70);
    assert.deepEqual(both.warnings?.map(({ path, severity }) => [path, severity]), Array.from({ length: told }, () => ["$.massKg", "warning"]));
    const complete = humanResult("human.measure", both);
    assert.deepEqual(complete.warnings?.map(({ severity, segments }) => [severity, segments]) ?? [],
      told ? [["warning", ["massKg"]]] : []);
  }
  assert.ok(measured.success);
  const spans = (Object.keys(HUMAN_MEASURES) as (keyof typeof HUMAN_MEASURES)[]).filter(
    (name): name is HumanMeasureOf<"joint"> => HUMAN_MEASURES[name].type === "joint",
  );
  assert.ok(spans.length);
  for (const name of spans) {
    const stations = humanMeasurePlaces(HUMAN_MEASURES[name]).map(({ joint, tip }) => {
      const row = observations.find((item) => item.joint === joint)!;
      const point = tip ? row.toward : row.center;
      return { joint, frame: row.frame, source: row.source, point };
    });
    const selected = humanBodyMeasure({ type: "joint", name, stations });
    assert.ok(selected.success, name);
    assert.equal(selected.value, measured.value[name], name);
  }
  assert.equal(measured.value.handBreadth, 0.08);
  assert.equal(measured.value.footLength, 0.25);
  assert.equal(measured.value.mass, 20 * 1.8 * 1.8);
  assert.equal(measured.value.hipHeight > 1, true);
});
