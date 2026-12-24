import assert from "node:assert/strict";

import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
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

import { resolveRingModules } from "../ring-modules/resolveRingModules";
import { humanCarrierTotal } from "./humanCarrierTotal";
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
      centre: { x: left, y, z: 0 }, depth: 0.5, breadth: 0.5,
      points: [
        { x: left + 0.5, y, z: 0.5 }, { x: left + 0.5, y, z: -0.5 },
        { x: left - 0.5, y, z: -0.5 }, { x: left - 0.5, y, z: 0.5 },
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
  ], 4, undefined, undefined);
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
        bone: bone as AutoMovieHumanJointName, parent: parent as AutoMovieHumanJointName | null, carrier: bone, position: [origin.x, origin.y, origin.z],
        tip: bone === last ? [1.02, 1.98, 3.015] : null,
      }),
    );
    const bones: IAutoMovieHumanBindBone[] = [
      { bone: base, parent: hand, position: [1, 2, 3], tip: null, radius: 0.01 },
      { bone: middle, parent: base, position: [1.02, 2, 3], tip: null, radius: 0.008 },
      { bone: last, parent: middle, position: [1.02, 1.98, 3], tip: [1.02, 1.98, 3.015], radius: 0.005 },
    ];
    const modules: Module[] = [
      cube(hand, 0), cube(base, 1), cube(middle, 1.02), ...resolveRingModules(bones, last),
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
    ], 0.28, undefined, undefined);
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

test("a mass that cannot be used is left out and named", (): void => {
  const carriers: AutoMovieHumanoidBone[] = ["rightHand", "rightThumbDistal"];
  const hand: Mass = { bone: "rightHand", massKg: 0.5, source: "fixture palm" };
  const digit: Mass = { bone: "rightThumbDistal", massKg: 0.02, source: "fixture digit" };
  const read = (rows: readonly Mass[]): { masses: Record<string, number>; told: string[] } => {
    const result = humanSegmentMasses(carriers, rows, 0.52, undefined, undefined);
    assert.ok(result.success);
    assert.ok((result.warnings ?? []).every(({ severity }) => severity === "warning"));
    return {
      masses: Object.fromEntries([...result.value.parts].map(([bone, { massKg }]) => [bone, massKg])),
      told: (result.warnings ?? []).map(({ segments }) => segments.join(".")),
    };
  };
  const both: Record<string, number> = { rightHand: 0.5, rightThumbDistal: 0.02 };
  assert.deepEqual(read([hand, digit]), { masses: both, told: [] });
  assert.deepEqual(read([{ ...hand, massKg: 0.4 }, hand]), { masses: { rightHand: 0.5 }, told: ["segmentMasses.1.bone"] });
  assert.deepEqual(read([hand, { ...digit, source: " " }]), { masses: both, told: ["segmentMasses.1.source"] });
  for (const massKg of [-0.02, 0, Infinity, Number.NaN])
    assert.deepEqual(read([hand, { ...digit, massKg }]), { masses: { rightHand: 0.5 }, told: ["segmentMasses.1.massKg"] });
  assert.deepEqual(read([hand, { ...digit, bone: "leftHand" }]), { masses: { rightHand: 0.5 }, told: ["segmentMasses.1.bone"] });
});

test("a stated weight counts before a prior, and without any weight the masses are unknown", (): void => {
  const read = (...weight: Parameters<typeof humanCarrierTotal>): [number | null, number] => {
    const { total, warnings } = humanCarrierTotal(...weight);
    return [total, warnings.length];
  };
  const mass = { type: "mass", ageYears: 25, massKg: 53 } as const;
  const index = { type: "bmi", ageYears: 25, bmi: 20 } as const;
  assert.deepEqual(read(52, undefined, undefined), [52, 0]);
  assert.deepEqual(read(53, mass, undefined), [53, 0]);
  assert.deepEqual(read(52, mass, undefined), [52, 1]);
  assert.deepEqual(read(undefined, mass, undefined), [53, 0]);
  assert.deepEqual(read(undefined, index, 2), [80, 0]);
  assert.deepEqual(read(undefined, index, undefined), [null, 0]);
  assert.deepEqual(read(-1, mass, undefined), [53, 1]);
  assert.deepEqual(read(Number.NaN, undefined, undefined), [null, 1]);
  const unknown = humanSegmentMasses(["hips"], [], undefined, undefined, undefined);
  assert.ok(!unknown.success);
  assert.equal(unknown.value, null);
  assert.deepEqual(unknown.errors.map(({ segments }) => segments), [["massKg"]]);
});

test("weighed parts keep their masses, and the others share the rest by the prior", (): void => {
  const carriers = ["hips", "spine", "head"] as const;
  const body: IAutoMovieModelProducts.IHumanoid["joints"] = carriers.map((bone, i) => ({
    bone, parent: i ? carriers[i - 1]! : null, carrier: bone, position: [0, i, 0], tip: null,
  }));
  const layout: ReturnType<typeof humanSegmentLayout> = carriers.map((bone, i) => ({
    bone, parent: i ? carriers[i - 1]! : null, origin: { x: 0, y: i, z: 0 },
  }));
  const geometry = humanSegmentGeometry({ layout, joints: body, bones: [], modules: carriers.map((bone) => cube(bone, 0)) });
  assert.ok(geometry.success);
  const properties = humanSegmentProperties(geometry.value);
  assert.ok(properties.success);
  const divide = (total: number | null, weighed: Partial<Record<(typeof carriers)[number], number>>): { masses: number[]; total: number; told: string[] } => {
    const parts: Map<AutoMovieHumanoidBone, Mass> = new Map(Object.entries(weighed).map(([bone, massKg]) =>
      [bone as AutoMovieHumanoidBone, { bone: bone as AutoMovieHumanoidBone, massKg, source: "a scale" }]));
    const result = humanSegments(properties.value, { total, parts });
    assert.ok(result.success);
    const masses: number[] = result.value.segments.map(({ mass }) => mass);
    assert.ok(nclose(masses.reduce((sum, mass) => sum + mass, 0), result.value.mass, 1e-12));
    return { masses, total: result.value.mass, told: (result.warnings ?? []).map(({ segments }) => segments.join(".")) };
  };
  const near = (actual: readonly number[], expected: readonly number[]): void =>
    assert.ok(actual.length === expected.length && actual.every((mass, i) => nclose(mass, expected[i]!, 1e-12)), JSON.stringify(actual));
  // Dempster gives the three parts 0.142, 0.139 and 0.0694 of the whole body.
  const rest: number = 0.139 + 0.0694;
  const kept = divide(30, { hips: 10 });
  near(kept.masses, [10, 20 * 0.139 / rest, 20 * 0.0694 / rest]);
  assert.deepEqual([kept.total, kept.told], [30, ["segmentMasses"]]);
  // Without a weight, or with one that leaves nothing, the weighed part decides.
  for (const [total, told] of [[null, ["segmentMasses"]], [8, ["segmentMasses", "massKg"]]] as const) {
    const led = divide(total, { hips: 14.2 });
    near(led.masses, [14.2, 13.9, 6.94]);
    assert.deepEqual(led.told, told);
  }
  assert.deepEqual(divide(17, { hips: 10, spine: 5, head: 2 }), { masses: [10, 5, 2], total: 17, told: [] });
  assert.deepEqual(divide(20, { hips: 10, spine: 5, head: 2 }), { masses: [10, 5, 2], total: 17, told: ["massKg"] });
  // A sum that differs by rounding only is the stated weight.
  assert.deepEqual(divide(0.6, { hips: 0.1, spine: 0.2, head: 0.3 }), { masses: [0.1, 0.2, 0.3], total: 0.6, told: [] });
});
