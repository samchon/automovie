import assert from "node:assert/strict";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieResolveHumanoidRingModules,
} from "@automovie/interface";
import { test } from "vitest";

import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanSegmentMasses } from "./humanSegmentMasses";
import { humanSegmentProperties } from "./humanSegmentProperties";
import { humanSegments } from "./humanSegments";

type Mass = IAutoMovieHumanInput.ISegmentMass;
type Module = IAutoMovieResolveHumanoidRingModules.IModule;

function cube(bone: string, left: number): Module {
  return {
    bone, axis: { x: 0, y: 1, z: 0 }, breadth: null, pole: null,
    rings: [0, 0.5, 1].map((y) => ({
      centre: { x: 0, y, z: left }, depth: 0.5, breadth: 0.5,
      points: [
        { x: 0.5, y, z: left + 0.5 }, { x: 0.5, y, z: left - 0.5 },
        { x: -0.5, y, z: left - 0.5 }, { x: -0.5, y, z: left + 0.5 },
      ],
    })),
  };
}

test("measured masses scale compound inertia and preserve articulated digit centres", (): void => {
  const bones = ["leftHand", "leftIndexProximal"] as const;
  const body: IAutoMovieModelProducts.IHumanoid = {
    skeleton: {
      id: "fixture",
      bones: bones.map((bone, i) => ({
        bone, parent: i ? "leftHand" : null, constraint: null,
        rest: {
          translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
        },
      })),
    },
    joints: bones.map((bone, i) => ({
      bone, parent: i ? "leftHand" : null, carrier: bone, position: [i + 1, 0, 0], tip: null,
    })),
  };
  const layout = humanSegmentLayout(body);
  const geometry = humanSegmentGeometry({
    layout, joints: body.joints, modules: [cube(bones[0], 1), cube(bones[1], 2)],
  });
  assert.ok(geometry.success);
  const hull = geometry.value[1]!.shapes[0]!;
  assert.ok(hull.kind === "hull");
  assert.equal(Math.min(...hull.points.map((p) => p.x)), -0.5);
  assert.equal(Math.max(...hull.points.map((p) => p.x)), 0.5);
  const properties = humanSegmentProperties(geometry.value);
  assert.ok(properties.success);
  const masses = humanSegmentMasses(bones, [
    { bone: "leftIndexProximal", massKg: 1, source: "fixture digit" },
    { bone: "leftHand", massKg: 3, source: "fixture palm" },
  ], 4, undefined);
  assert.ok(masses.success);
  const result = humanSegments(properties.value, masses.value);
  assert.ok(result.success);
  assert.deepEqual(result.value.joints, [{ parent: "leftHand", child: "leftIndexProximal" }]);
  assert.equal(result.value.mass, 4);
  assert.ok(Math.abs(result.value.centerOfMass.x - 1.25) < 1e-12);
  assert.ok(Math.abs(result.value.centerOfMass.y - 0.5) < 1e-12);
  const [hand, finger] = result.value.segments;
  assert.ok(hand && finger);
  assert.equal(hand.shapes.length, 2);
  assert.ok(Math.abs(hand.centerOfMass.x) < 1e-12 && Math.abs(finger.centerOfMass.x) < 1e-12);
  // A unit cube has principal moments m/6, independent of the internal cut.
  for (const moment of Object.values(hand.inertia)) assert.ok(Math.abs(moment - 0.5) < 1e-12);
  for (const moment of Object.values(finger.inertia)) assert.ok(Math.abs(moment - 1 / 6) < 1e-12);
  assert.ok(result.value.provenance.includes("fixture digit"));
  assert.ok(!humanSegmentGeometry({ layout, joints: body.joints, modules: [cube(bones[0], 1)] }).success);
  const open = cube(bones[1], 2);
  assert.ok(!humanSegmentGeometry({
    layout, joints: body.joints, modules: [cube(bones[0], 1), { ...open, rings: open.rings.slice(0, 1) }],
  }).success);
});

test("unknown, duplicated or missing segments cannot be hidden in a total", (): void => {
  const carriers: AutoMovieHumanoidBone[] = ["rightHand", "rightThumbDistal"];
  const hand: Mass = { bone: "rightHand", massKg: 0.5, source: "fixture palm" };
  const digit: Mass = { bone: "rightThumbDistal", massKg: 0.02, source: "fixture digit" };
  const readings: Mass[] = [hand, digit];
  const measured = humanSegmentMasses(carriers, readings, undefined, { type: "mass", ageYears: 25, massKg: 0.52 });
  assert.ok(measured.success);
  for (const rows of [[hand], [hand, hand], [hand, { ...digit, source: " " }],
    [hand, { ...digit, massKg: -0.02 }], [hand, { ...digit, bone: "leftHand" as const }]])
    assert.ok(!humanSegmentMasses(carriers, rows, 0.52, undefined).success);
  assert.ok(!humanSegmentMasses(carriers, readings, 0.5, undefined).success);
  assert.ok(!humanSegmentMasses(carriers, readings, undefined, undefined).success);
  assert.ok(!humanSegmentMasses(carriers, readings, 0.52, { type: "bmi", ageYears: 25, bmi: 21 }).success);
  assert.ok(!humanSegmentMasses(carriers, readings, 0.52, { type: "mass", ageYears: 25, massKg: 0.53 }).success);
});
