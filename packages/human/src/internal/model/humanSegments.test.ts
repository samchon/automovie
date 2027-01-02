import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieFigureBone,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test, vi } from "vitest";

import { resolveRingModules } from "../ring-modules/resolveRingModules";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { humanCarrierTotal } from "./humanCarrierTotal";
import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanSegmentMasses } from "./humanSegmentMasses";
import { humanSegmentProperties } from "./humanSegmentProperties";
import { humanSegments } from "./humanSegments";
import { overlappingParts } from "./overlappingParts";

type Mass = IAutoMovieHumanInput.ISegmentMass;
type Module = IAutoMovieRingModule;

function cube(bone: string, left: number, height: number = 1): Module {
  return {
    bone, axis: { x: 0, y: 1, z: 0 }, breadth: null, pole: null,
    rings: [0, height / 2, height].map((y) => ({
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
    bones: bones.map((bone, i) => ({
      bone, parent: i ? "leftLowerArm" : null,
      rest: {
        translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
      },
    })),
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
  assert.equal(result.value.mass, 4);
  const [arm, hand] = result.value.segments;
  assert.ok(arm && hand);
  assert.equal(geometry.value[0]!.shapes.length, 2);
  assert.ok(vclose(arm.centerOfMass, { x: 0, y: 0.5, z: 0 }, 1e-12) && vclose(hand.centerOfMass, { x: 0, y: 0.5, z: 0 }, 1e-12));
  // A unit cube has principal moments m/6, independent of the internal cut.
  for (const moment of Object.values(arm.inertia)) assert.ok(Math.abs(moment - 0.5) < 1e-12);
  for (const moment of Object.values(hand.inertia)) assert.ok(Math.abs(moment - 1 / 6) < 1e-12);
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
    const bones: IAutoMovieFigureBone[] = [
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
    const [, root, bend, tip] = result.value.segments;
    const [palm, ...digits] = geometry.value;
    assert.ok(palm && palm.shapes.length === 2 && palm.shapes.every((shape) => shape.kind === "hull"));
    assert.ok(root && bend && tip);
    assert.ok(vclose(root.centerOfMass, { x: 0.01, y: 0, z: 0 }, 1e-12));
    assert.ok(vclose(bend.centerOfMass, { x: 0, y: -0.01, z: 0 }, 1e-12));
    assert.ok(vclose(tip.centerOfMass, { x: 0, y: 0, z: 0.005 }, 1e-12));
    // At equal radius and half-length the axial moment per kg is 23/50
    // of radius squared and both transverse moments are 121/100.
    assert.ok(vclose(root.inertia, { x: 1.21e-6, y: 4.6e-7, z: 1.21e-6 }, 1e-16));
    function span(digit: 0 | 1 | 2, axis: "x" | "y" | "z", low: number, high: number): void {
      const { carrier: { origin }, shapes } = digits[digit]!;
      assert.equal(shapes.length, 1);
      const shape: IAutoMoviePhysicalShape = shapes[0]!;
      assert.ok(shape.kind === "capsule");
      const direction: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      direction[axis] = 1;
      const [min, max] = AutoMovieGeometryPhysics.preparePhysicalShapeSpan(shape)(
        { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } }, direction);
      assert.ok(nclose(min, low, 1e-12) && nclose(max, high, 1e-12));
    }
    span(0, "x", 0.99, 1.03);
    span(1, "y", 1.972, 2.008);
    span(2, "z", 2.995, 3.015);
    span(2, "x", 1.015, 1.025);
    assert.ok(!humanSegmentGeometry({ layout, joints, bones: bones.slice(1), modules }).success);
    assert.ok(!humanSegmentGeometry({ layout, joints, bones, modules: [...modules, modules[1]!] }).success);
    assert.ok(!humanSegmentGeometry({
      layout, bones, modules, joints: joints.map((joint) => ({ ...joint, tip: null })),
    }).success);
  }
});

test("a mass that cannot be used is left out and named", (): void => {
  const carriers: string[] = ["rightHand", "rightThumbDistal"];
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
  for (const massKg of [-0.02, 0, -Number.MIN_VALUE, -Number.MAX_VALUE])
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
  const prior = { ...index, bmi: 25 };
  assert.deepEqual(read(undefined, prior, 1.6), [64, 0]);
  assert.deepEqual(read(64, prior, 1.6), [64, 0]);
  assert.deepEqual(read(65, prior, 1.6), [65, 1]);
  assert.deepEqual(read(64, prior, undefined), [64, 0]);
  assert.deepEqual(read(undefined, index, undefined), [null, 0]);
  assert.deepEqual(read(-1, mass, undefined), [53, 1]);
  assert.deepEqual(read(0, undefined, undefined), [null, 1]);
  const unknown = humanSegmentMasses(["hips"], [], undefined, undefined, undefined);
  assert.ok(!unknown.success);
  assert.equal(unknown.value, null);
  assert.deepEqual(unknown.errors.map(({ segments }) => segments), [["massKg"]]);
});

test("weighed parts keep their masses, and the others share the rest by volume", (): void => {
  const carriers = ["hips", "spine", "head"] as const;
  const heights: readonly number[] = [1, 2, 1];
  const body: IAutoMovieModelProducts.IHumanoid["joints"] = carriers.map((bone, i) => ({
    bone, parent: i ? carriers[i - 1]! : null, carrier: bone, position: [0, i * 2, 0], tip: null,
  }));
  const layout: ReturnType<typeof humanSegmentLayout> = carriers.map((bone, i) => ({
    bone, parent: i ? carriers[i - 1]! : null, origin: { x: 0, y: i * 2, z: 0 },
  }));
  const geometry = humanSegmentGeometry({
    layout,
    joints: body,
    bones: [],
    modules: carriers.map((bone, i) => cube(bone, 0, heights[i])),
  });
  assert.ok(geometry.success);
  const properties = humanSegmentProperties(geometry.value);
  assert.ok(properties.success);
  const divide = (total: number | null, weighed: Partial<Record<(typeof carriers)[number], number>>): { masses: number[]; total: number; told: string[] } => {
    const parts: Map<string, Mass> = new Map(Object.entries(weighed).map(([bone, massKg]) =>
      [bone, { bone, massKg, source: "a scale" }]));
    const result = humanSegments(properties.value, { total, parts });
    assert.ok(result.success);
    const masses: number[] = result.value.segments.map(({ mass }) => mass);
    assert.ok(nclose(masses.reduce((sum, mass) => sum + mass, 0), result.value.mass, 1e-12));
    return { masses, total: result.value.mass, told: (result.warnings ?? []).map(({ segments }) => segments.join(".")) };
  };
  const near = (actual: readonly number[], expected: readonly number[]): void =>
    assert.ok(actual.length === expected.length && actual.every((mass, i) => nclose(mass, expected[i]!, 1e-12)), JSON.stringify(actual));
  // Volumes are 1, 2 and 1 m^3, so unweighed parts split the remainder 2:1.
  const kept = divide(34, { hips: 10 });
  near(kept.masses, [10, 16, 8]);
  assert.deepEqual([kept.total, kept.told], [34, ["segmentMasses"]]);
  // Without a weight, or with one that leaves nothing, the weighed part's implied density decides.
  for (const [total, told] of [[null, ["segmentMasses"]], [8, ["segmentMasses", "massKg"]]] as const) {
    const led = divide(total, { hips: 10 });
    near(led.masses, [10, 20, 10]);
    assert.deepEqual(led.told, told);
  }
  assert.deepEqual(divide(17, { hips: 10, spine: 5, head: 2 }), { masses: [10, 5, 2], total: 17, told: [] });
  assert.deepEqual(divide(20, { hips: 10, spine: 5, head: 2 }), { masses: [10, 5, 2], total: 17, told: ["massKg"] });
  // A sum that differs by rounding only is the stated weight.
  assert.deepEqual(divide(0.6, { hips: 0.1, spine: 0.2, head: 0.3 }), { masses: [0.1, 0.2, 0.3], total: 0.6, told: [] });
  // Any non-human carrier names receive masses in proportion to volume.
  const dogBones: readonly string[] = ["barrel", "chest", "tail"];
  const quadruped = properties.value.map((entry, i) => ({
    ...entry,
    carrier: { ...entry.carrier, bone: dogBones[i]!, parent: i === 0 ? null : dogBones[i - 1]! },
  }));
  const dog = humanSegments(quadruped, { total: 20, parts: new Map() });
  assert.ok(dog.success);
  near(dog.value.segments.map(({ mass }) => mass), [5, 10, 5]);
  // A part with zero volume is refused with its name.
  const zero = humanSegments(
    properties.value.map((entry, i) => (i === 1 ? { ...entry, properties: { ...entry.properties, mass: 0 } } : entry)),
    { total: 20, parts: new Map() },
  );
  assert.equal(zero.success, false);
  assert.equal(zero.errors[0]!.value, "spine");
});

test.each([32, 64])("unweighed parts never enumerate the %i carriers", (count) => {
  let reads = 0;
  const names = new Proxy(Array.from({ length: count }, (_, i) => "carrier" + i), {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  const missing = humanSegmentMasses(names, [], undefined, undefined, undefined);
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map(({ segments }) => segments), [["massKg"]]);
  const unknown = reads;
  reads = 0;
  const stated = humanSegmentMasses(names, [], 54, undefined, undefined);
  assert.ok(stated.success);
  assert.equal(stated.value.total, 54);
  assert.equal(stated.value.parts.size, 0);
  const total = reads;
  reads = 0;
  const last = "carrier" + (count - 1);
  const part = { bone: last, massKg: 1, source: "weighing" };
  const measured = humanSegmentMasses(names, [part, { ...part, bone: "other" }], 54, undefined, undefined);
  assert.ok(measured.success);
  assert.deepEqual([...measured.value.parts], [[last, part]]);
  assert.deepEqual(measured.warnings?.map(({ segments }) => segments), [["segmentMasses", 1, "bone"]]);
  assert.ok(reads <= count);
  assert.deepEqual({ unknown, total }, { unknown: 0, total: 0 });
});

test("rig demand for mass follows actual weights and preserves missing weight findings", (): void => {
  const calls: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe({ name, type }) {
      if (type === "execute" && (name === "human.segments" || name === "human.segmentProperties")) calls.push(name);
    },
  });
  try {
    const human = { type: "human", id: "mass-demand", parameters: HUMAN_TEST_PEOPLE.averageMan.params } as const;
    const weighted = { ...human, massKg: 72 };
    assert.ok(compiler.model.product(weighted, { type: "skeleton" }).success);
    assert.ok(compiler.model.product(weighted, { type: "solids" }).success);
    assert.deepEqual(calls, []);
    const empty = compiler.model.product(human, { type: "rig" });
    assert.ok(empty.success);
    assert.ok(empty.value.links.length && empty.value.links.every(({ mass }) => mass === null));
    assert.ok(empty.warnings?.some(({ producer }) => producer === "human.segments"));
    const absent = calls.splice(0);
    const totals: number[] = [];
    for (const massKg of [72, 80, 72]) {
      const rig = compiler.model.product({ ...weighted, massKg }, { type: "rig" });
      assert.ok(rig.success);
      totals.push(rig.value.links.reduce((sum, { mass }) => sum + mass!.mass, 0));
    }
    assert.ok(totals.every((mass, i) => nclose(mass, i === 1 ? 80 : 72, 0.001)));
    assert.deepEqual(calls.filter((name) => name === "human.segmentProperties"), ["human.segmentProperties"]);
    assert.deepEqual(absent, []);
  } finally {
    compiler.close();
  }
});

test("bilateral hull and mass mirroring skips redundant convex hull builds and mass integrations", (): void => {
  const layout: ReturnType<typeof humanSegmentLayout> = [
    { bone: "hips", parent: null, origin: { x: 0, y: 0, z: 0 } },
    { bone: "leftUpperArm", parent: "hips", origin: { x: 1, y: 0, z: 0 } },
    { bone: "rightUpperArm", parent: "hips", origin: { x: -1, y: 0, z: 0 } },
  ];
  const joints: IAutoMovieModelProducts.IHumanoid["joints"] = layout.map(({ bone, parent, origin }) => ({
    bone: bone as AutoMovieHumanJointName,
    parent: parent as AutoMovieHumanJointName | null,
    carrier: bone,
    position: [origin.x, origin.y, origin.z],
    tip: null,
  }));
  const symmetricModules: Module[] = [
    cube("hips", 0, 1),
    cube("leftUpperArm", 1, 1),
    cube("rightUpperArm", -1, 1),
  ];
  const asymmetricModules: Module[] = [
    cube("hips", 0, 1),
    cube("leftUpperArm", 1, 1),
    cube("rightUpperArm", -1, 1.4),
  ];
  const buildSpy = vi.spyOn(AutoMovieGeometryPhysicalHullFaces, "build");
  const massSpy = vi.spyOn(AutoMovieGeometryPhysics, "hullFacesMass");
  try {
    const symGeom = humanSegmentGeometry({ layout, joints, bones: [], modules: symmetricModules });
    assert.ok(symGeom.success);
    const symBuilds: number = buildSpy.mock.calls.length;
    const symProps = humanSegmentProperties(symGeom.value);
    assert.ok(symProps.success);
    const symMasses: number = massSpy.mock.calls.length;

    // Right arm matches left arm's volume and mirrored centre of mass exactly.
    const leftProp = symProps.value.find(({ carrier }) => carrier.bone === "leftUpperArm")!.properties;
    const rightProp = symProps.value.find(({ carrier }) => carrier.bone === "rightUpperArm")!.properties;
    assert.equal(rightProp.mass, leftProp.mass);
    assert.ok(vclose(rightProp.centerOfMass, { x: -leftProp.centerOfMass.x, y: leftProp.centerOfMass.y, z: leftProp.centerOfMass.z }, 1e-12));
    assert.ok(vclose(rightProp.inertia, leftProp.inertia, 1e-12));

    buildSpy.mockClear();
    massSpy.mockClear();
    const asymGeom = humanSegmentGeometry({ layout, joints, bones: [], modules: asymmetricModules });
    assert.ok(asymGeom.success);
    const asymBuilds: number = buildSpy.mock.calls.length;
    const asymProps = humanSegmentProperties(asymGeom.value);
    assert.ok(asymProps.success);
    const asymMasses: number = massSpy.mock.calls.length;

    // Work-count guard: symmetric pair builds/integrates hips + left only (4 bands),
    // while asymmetric control builds/integrates all three carriers (6 bands).
    assert.equal(symBuilds, 4);
    assert.equal(symMasses, 4);
    assert.equal(asymBuilds, 6);
    assert.equal(asymMasses, 6);
  } finally {
    buildSpy.mockRestore();
    massSpy.mockRestore();
  }
});

test("rest AABB culling skips separation core preparation on disjoint carriers", (): void => {
  const unitBoxPoints: IAutoMovieVector3[] = [
    { x: -0.1, y: -0.1, z: -0.1 }, { x: 0.1, y: -0.1, z: -0.1 },
    { x: -0.1, y: 0.1, z: -0.1 }, { x: 0.1, y: 0.1, z: -0.1 },
    { x: -0.1, y: -0.1, z: 0.1 }, { x: 0.1, y: -0.1, z: 0.1 },
    { x: -0.1, y: 0.1, z: 0.1 }, { x: 0.1, y: 0.1, z: 0.1 },
  ];
  const prebuiltHull = AutoMovieGeometryPhysicalHullFaces.build(unitBoxPoints, false);
  let hullReads: number = 0;
  const trackedBox = (id: string): IAutoMoviePhysicalShape => ({
    id,
    kind: "hull",
    material: "skin",
    points: unitBoxPoints,
    get hull() {
      ++hullReads;
      return prebuiltHull;
    },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
  });
  const makeChain = (tipX: number): readonly overlappingParts.IPart[] => [
    { bone: "a", parent: null, origin: { x: 0, y: 0, z: 0 }, shapes: [trackedBox("a")] },
    { bone: "b", parent: "a", origin: { x: 0.5, y: 0, z: 0 }, shapes: [trackedBox("b")] },
    { bone: "c", parent: "b", origin: { x: 1.0, y: 0, z: 0 }, shapes: [trackedBox("c")] },
    { bone: "d", parent: "c", origin: { x: tipX, y: 0, z: 0 }, shapes: [trackedBox("d")] },
  ];
  const disjoint = overlappingParts(makeChain(1.5), undefined, 3);
  assert.deepEqual(disjoint, []);
  // Work-count guard: rest AABB culling avoids reading prebuilt hull faces for separation cores.
  assert.equal(hullReads, 0);

  // Positive control: bringing `d` (3 joints from `a`) into overlap with `a` invokes exact separation.
  const overlapped = overlappingParts(makeChain(0.05), undefined, 3);
  assert.ok(hullReads >= 2);
  assert.equal(overlapped.length, 1);
  assert.equal(overlapped[0]!.a, "a");
  assert.equal(overlapped[0]!.b, "d");
  assert.equal(overlapped[0]!.joints, 3);
  assert.ok(nclose(overlapped[0]!.depth!, 0.15, 1e-6));
});
