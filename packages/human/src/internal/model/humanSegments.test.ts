import assert from "node:assert/strict";

import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryHumanoidRings, AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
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

test("measured masses scale compound hull inertia and preserve wrist centres", (): void => {
  const bones = ["leftLowerArm", "leftHand"] as const;
  const body: IAutoMovieModelProducts.IHumanoid = {
    skeleton: {
      id: "fixture",
      bones: bones.map((bone, i) => ({
        bone, parent: i ? "leftLowerArm" : null, constraint: null,
        rest: {
          translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
        },
      })),
    },
    joints: bones.map((bone, i) => ({
      bone, parent: i ? "leftLowerArm" : null, carrier: bone, position: [i + 1, 0, 0], tip: null,
    })),
  };
  const layout = humanSegmentLayout(body);
  const geometry = humanSegmentGeometry({
    layout, joints: body.joints, bones: [], modules: [cube(bones[0], 1), cube(bones[1], 2)],
  });
  assert.ok(geometry.success);
  const hull = geometry.value[1]!.shapes[0]!;
  assert.ok(hull.kind === "hull");
  assert.equal(Math.min(...hull.points.map((p) => p.x)), -0.5);
  assert.equal(Math.max(...hull.points.map((p) => p.x)), 0.5);
  const properties = humanSegmentProperties(geometry.value);
  assert.ok(properties.success);
  const masses = humanSegmentMasses(bones, [
    { bone: "leftHand", massKg: 1, source: "fixture palm" },
    { bone: "leftLowerArm", massKg: 3, source: "fixture forearm" },
  ], 4, undefined);
  assert.ok(masses.success);
  const result = humanSegments(properties.value, masses.value);
  assert.ok(result.success);
  assert.deepEqual(result.value.joints, [{ parent: "leftLowerArm", child: "leftHand" }]);
  // A pair is left out only where the body has both of its carriers.
  assert.deepEqual(result.value.collisionExclusions, []);
  assert.equal(result.value.mass, 4);
  assert.ok(Math.abs(result.value.centerOfMass.x - 1.25) < 1e-12);
  assert.ok(Math.abs(result.value.centerOfMass.y - 0.5) < 1e-12);
  const [arm, hand] = result.value.segments;
  assert.ok(arm && hand);
  assert.equal(arm.shapes.length, 2);
  assert.ok(Math.abs(arm.centerOfMass.x) < 1e-12 && Math.abs(hand.centerOfMass.x) < 1e-12);
  // A unit cube has principal moments m/6, independent of the internal cut.
  for (const moment of Object.values(arm.inertia)) assert.ok(Math.abs(moment - 0.5) < 1e-12);
  for (const moment of Object.values(hand.inertia)) assert.ok(Math.abs(moment - 1 / 6) < 1e-12);
  assert.ok(result.value.provenance.includes("fixture palm"));
  assert.ok(!humanSegmentGeometry({ layout, joints: body.joints, bones: [], modules: [cube(bones[0], 1)] }).success);
  const open = cube(bones[1], 2);
  assert.ok(!humanSegmentGeometry({
    layout, joints: body.joints, bones: [], modules: [cube(bones[0], 1), { ...open, rings: open.rings.slice(0, 1) }],
  }).success);
});

test("finger joints share cap centres and the distal cap reaches the measured fingertip", (): void => {
  for (const [hand, base, middle, last] of [
    ["leftHand", "leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"],
    ["rightHand", "rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal"],
  ] as const) {
    const layout: ReturnType<typeof humanSegmentLayout> = [
      { bone: hand, parent: null, origin: { x: 0, y: 0, z: 0 } },
      { bone: base, parent: hand, origin: { x: 1, y: 2, z: 3 } },
      { bone: middle, parent: base, origin: { x: 1.02, y: 2, z: 3 } },
      { bone: last, parent: middle, origin: { x: 1.02, y: 1.98, z: 3 } },
    ];
    const joints: IAutoMovieModelProducts.IHumanoid["joints"] = layout.map(
      ({ bone, parent, origin }): IAutoMovieModelProducts.IHumanoid["joints"][number] => ({
        bone, parent, carrier: bone, position: [origin.x, origin.y, origin.z],
        tip: bone === last ? [1.02, 1.98, 3.015] : null,
      }),
    );
    const bones: IAutoMovieHumanBindBone[] = [
      { bone: base, parent: hand, position: [3, 2, 1], tip: null, radius: 0.01 },
      { bone: middle, parent: base, position: [3, 2, 1.02], tip: null, radius: 0.008 },
      { bone: last, parent: middle, position: [3, 1.98, 1.02], tip: [3.015, 1.98, 1.02], radius: 0.005 },
    ];
    const modules: Module[] = [
      cube(hand, 0), cube(base, 1), cube(middle, 1.02), ...AutoMovieGeometryHumanoidRings.resolve(bones, last),
    ];
    const geometry: ReturnType<typeof humanSegmentGeometry> = humanSegmentGeometry({ layout, joints, bones, modules });
    assert.ok(geometry.success);
    const properties: ReturnType<typeof humanSegmentProperties> = humanSegmentProperties(geometry.value);
    assert.ok(properties.success);
    const masses: ReturnType<typeof humanSegmentMasses> = humanSegmentMasses([hand, base, middle, last], [
      { bone: hand, massKg: 0.25, source: "fixture palm" },
      { bone: base, massKg: 0.01, source: "fixture digit" },
      { bone: middle, massKg: 0.01, source: "fixture digit" },
      { bone: last, massKg: 0.01, source: "fixture digit" },
    ], 0.28, undefined);
    assert.ok(masses.success);
    const result: ReturnType<typeof humanSegments> = humanSegments(properties.value, masses.value);
    assert.ok(result.success);
    const [palm, root, bend, tip] = result.value.segments;
    assert.ok(palm && palm.shapes.length === 2 && palm.shapes.every((shape) => shape.kind === "hull"));
    assert.ok(root && bend && tip);
    assert.deepEqual(result.value.joints, [
      { parent: hand, child: base }, { parent: base, child: middle }, { parent: middle, child: last },
    ]);
    assert.ok(result.value.provenance.includes("fixture digit"));
    assert.ok(vclose(root.centerOfMass, { x: 0.01, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(bend.centerOfMass, { x: 0, y: -0.01, z: 0 }, 1e-12));
    assert.ok(vclose(tip.centerOfMass, { x: 0, y: 0, z: 0.005 }, 1e-12));
    // At equal radius and half-length the axial moment per kg is 23/50
    // of radius squared and both transverse moments are 121/100.
    assert.ok(vclose(root.inertia, { x: 1.21e-6, y: 4.6e-7, z: 1.21e-6 }, 1e-16));
    function span(segment: IAutoMoviePhysicalSegment, axis: "x" | "y" | "z", low: number, high: number): void {
      assert.equal(segment.shapes.length, 1);
      const shape: IAutoMoviePhysicalShape = segment.shapes[0]!;
      assert.ok(shape.kind === "capsule");
      const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      direction[axis] = 1;
      const [min, max] = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(shape)(segment.neutral, direction);
      assert.ok(nclose(min, low, 1e-12) && nclose(max, high, 1e-12));
    }
    span(root, "x", 0.99, 1.03);
    span(bend, "y", 1.972, 2.008);
    span(tip, "z", 2.995, 3.015);
    span(tip, "x", 1.015, 1.025);
    assert.ok(!humanSegmentGeometry({ layout, joints, bones: bones.slice(1), modules }).success);
    assert.ok(!humanSegmentGeometry({ layout, joints, bones, modules: [...modules, modules[1]!] }).success);
    assert.ok(!humanSegmentGeometry({
      layout, bones, modules, joints: joints.map((joint) => ({ ...joint, tip: null })),
    }).success);
  }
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
