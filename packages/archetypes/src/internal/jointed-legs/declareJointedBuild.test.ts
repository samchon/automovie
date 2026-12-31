import { vclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { declareJointedBuild } from "./declareJointedBuild";
import type { IJointedBuild } from "./IJointedBuild";

const LIMB: IJointedBuild.ILimb = {
  id: "Leg",
  paired: true,
  color: "#000000",
  points: [
    [0.1, 0.3, 0],
    [0.4, 0.7, 0.2],
    [0.7, 0, 0.5],
    [0.8, 0, 0.6],
  ],
  radius: 0.01,
  joints: [
    { flexion: { least: -10, most: 40 }, twist: { least: -5, most: 20 } },
    { abduction: { least: 0, most: 0 }, twist: { least: 0, most: 0 } },
  ],
  foot: true,
};

const measure = (value: IAutoMovieModelDeclaration.IExpression<string>): number =>
  requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(value, {}, {}));

const direction = ({ x, y, z }: IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>) =>
  ({ x: measure(x), y: measure(y), z: measure(z) });

const declare = (build: IJointedBuild) =>
  declareJointedBuild<"length", string>(build, { dimension: "length" });

test("bends each limb in its own upright plane and turns its mirror image alike", (): void => {
  const { joints, rig } = declare({ bodies: [], limbs: [LIMB] });
  assert.equal(joints.length, 6);
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    for (const number of [1, 2, 3]) {
      const joint = joints.find(({ id }) => id === `${side}LegJoint${number}`);
      assert.ok(joint?.kind === "ball");
      const { x, y, z } = direction(joint.lateral);
      // Square to the way from the hip to the foot, and level.
      assert.ok(Math.abs(y) === 0);
      assert.ok(Math.abs(x * sign * 0.7 + z * 0.6) <= 1e-12);
      assert.ok(Math.abs(Math.hypot(x, z) - Math.hypot(0.7, 0.6)) <= 1e-12);
      if (number === 1) {
        assert.deepEqual(joint.flexion, { least: -10, most: 40 });
        assert.ok(joint.twist);
        assert.deepEqual(
          { least: measure(joint.twist.least), most: measure(joint.twist.most) },
          sign > 0 ? { least: -5, most: 20 } : { least: -20, most: 5 },
        );
      } else {
        // The list ends before the third bone, which turns freely.
        assert.equal(joint.twist === undefined, number === 3);
        assert.equal(joint.flexion, undefined);
      }
    }
  assert.deepEqual(
    rig.ends!.map(({ id, site }) => [id, site]),
    [["leftLeg", "leftLeg"], ["rightLeg", "rightLeg"]],
  );
});

test("bends a limb that stands straight under its root as one that reaches ahead", (): void => {
  const lateralOf = (points: IJointedBuild.ILimb["points"]) => {
    const joint = declare({ bodies: [], limbs: [{ ...LIMB, paired: false, points }] }).joints[0];
    assert.ok(joint?.kind === "ball");
    return direction(joint.lateral);
  };
  const upright = lateralOf([[0, 1, 0], [0, 0.5, 0.1], [0, 0, 0]]);
  const ahead = lateralOf([[0, 1, 0], [0, 0.5, 0.1], [0, 0, 1]]);
  assert.ok(vclose(upright, ahead, 0));
});

test("carries a body and a limb by the joint of their own side or of the middle", (): void => {
  const tail: IJointedBuild.IBody = {
    id: "tail",
    color: "#000000",
    shape: { type: "rod", radius: 0.1, from: [0, 0.3, 0], to: [0, 0.3, -1] },
    joint: {
      type: "hinge",
      id: "tailHinge",
      at: [0, 0.3, 0],
      axis: [0, 1, 0],
      along: [0, 0, -1],
      travel: 30,
      reverse: 20,
    },
  };
  const claw: IJointedBuild.IBody = {
    id: "Claw",
    paired: true,
    color: "#000000",
    rides: "LegJoint3",
    shape: { type: "ellipsoid", radii: [0.1, 0.1, 0.1], at: [0.9, 0, 0.7] },
  };
  const { joints, jointReferences } = declare({
    bodies: [tail, claw],
    limbs: [{ ...LIMB, rides: "tailHinge" }],
  });
  const of = (name: string) => joints.find(({ id }) => id === name)!;
  assert.deepEqual(of("leftLegJoint3").carries, ["leftLegBone3", "leftClaw"]);
  assert.deepEqual(of("rightLegJoint3").carries, ["rightLegBone3", "rightClaw"]);
  assert.equal(of("rightLegJoint1").rides, "tailHinge");
  assert.equal(of("tailHinge").rides, null);
  const ordered = declare({
    bodies: [claw, tail, { ...claw, id: "Pad" }],
    limbs: [LIMB],
  });
  assert.deepEqual(ordered.joints.filter(({ id }) => id.endsWith("Joint3")).map(({ carries }) => carries), [
    ["leftLegBone3", "leftClaw", "leftPad"],
    ["rightLegBone3", "rightClaw", "rightPad"],
  ]);
  assert.deepEqual(jointReferences, [
    { part: "leftClaw", joint: "leftLegJoint3" },
    { part: "rightClaw", joint: "rightLegJoint3" },
    { part: "leftLeg", joint: "tailHinge" },
    { part: "rightLeg", joint: "tailHinge" },
  ]);
  requireArchetypeFixture(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeCrab.create({ width: 0.12, mass: 0.18 })));
});

test("reports a part whose joint is not in the build and still draws it", (): void => {
  const build: IJointedBuild = {
    bodies: [{
      id: "Claw", paired: true, color: "#000000", rides: "ArmJoint1",
      shape: { type: "ellipsoid", radii: [0.1, 0.1, 0.1], at: [0.9, 0, 0.7] },
    }],
    limbs: [LIMB],
  };
  const { parts, joints, jointReferences } = declare(build);
  assert.deepEqual(jointReferences, [
    { part: "leftClaw", joint: "ArmJoint1" },
    { part: "rightClaw", joint: "ArmJoint1" },
  ]);
  const crab = AutoMovieArchetypeCrab.create({
    width: 0.12, mass: 0.18,
    build: { bodies: AutoMovieArchetypeCrab.BUILD.bodies.map((body) =>
      body.id === "Claw" ? { ...body, rides: "ArmJoint1" } : body,
    ) },
  });
  const result = archetypeFamilyCompiler.model.compile(crab);
  assert.ok(!result.success);
  assert.deepEqual(
    result.errors.map(({ producer, kind, segments, value, reason }) =>
      [producer, kind, segments, value, reason]),
    ["leftClaw", "rightClaw"].map((part, index) => [
      "model.bind", "reference", ["jointReferences", index, "joint"], "ArmJoint1",
      `${part} rides ArmJoint1, which is no joint of the build.`,
    ]),
  );
  assert.ok(result.value);
  const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(result.value, {
    tables: ["pose"], sites: [],
  }));
  for (const name of ["leftClaw", "rightClaw"]) {
    assert.ok(parts.some(({ id }) => id === name));
    assert.ok(joints.every(({ carries }) => !(carries as readonly string[]).includes(name)));
    const cells = result.value.model.parts.filter((part) => part.name === name);
    assert.ok(cells.length > 0, name);
    for (const cell of cells)
      assert.ok(reader.joints.every((joint) => !joint.parts.includes(cell.id)), name);
  }
});

test("declares fits only for structural attachments and never waives unrelated overlaps", (): void => {
  const build: IJointedBuild = {
    bodies: [
      {
        id: "trunk",
        color: "#000000",
        shape: { type: "ellipsoid", radii: [0.2, 0.2, 0.2], at: [0, 0.3, 0] },
      },
      {
        id: "seg2",
        color: "#000000",
        shape: { type: "ellipsoid", radii: [0.1, 0.1, 0.1], at: [0, 0.3, -0.25] },
        joint: {
          type: "hinge",
          id: "j2",
          at: [0, 0.3, -0.2],
          axis: [0, 1, 0],
          along: [0, 0, -1],
          travel: 30,
          reverse: 30,
        },
      },
      {
        // Deliberately collides with trunk across non-adjacent joint j3 -> j2 -> root.
        id: "seg3",
        rides: "j2",
        color: "#000000",
        shape: { type: "ellipsoid", radii: [0.15, 0.15, 0.15], at: [0, 0.3, -0.05] },
        joint: {
          type: "hinge",
          id: "j3",
          at: [0, 0.3, -0.3],
          axis: [0, 1, 0],
          along: [0, 0, -1],
          travel: 30,
          reverse: 30,
        },
      },
    ],
    limbs: [
      {
        // Paired legs colliding across left/right and with a distal bone hitting trunk.
        id: "LegA",
        paired: true,
        color: "#000000",
        radius: 0.03,
        points: [
          [0.01, 0.3, 0],
          [0.3, 0.3, 0],
          [0, 0.3, 0],
        ],
        joints: [{}, {}],
        foot: false,
      },
      {
        // Second limb colliding directly with LegA.
        id: "LegB",
        paired: true,
        color: "#000000",
        radius: 0.03,
        points: [
          [0.1, 0.3, 0],
          [0.3, 0.3, 0],
        ],
        joints: [{}],
        foot: false,
      },
    ],
  };
  const { fits } = declare(build);
  const hasFit = (a: string, b: string): boolean =>
    fits.some(({ parts }) => {
      const list = parts as readonly string[];
      return list.includes(a) && list.includes(b);
    });
  // Structural attachments ARE declared:
  assert.ok(hasFit("leftLegABone1", "leftLegABone2"), "consecutive limb bones");
  assert.ok(hasFit("trunk", "leftLegABone1"), "limb root seating in carrying body");
  assert.ok(hasFit("trunk", "seg2"), "parent-child body joint");
  assert.ok(hasFit("seg2", "seg3"), "adjacent articulated segments");
  // Accidental/unrelated overlaps are NEVER waived:
  assert.ok(!hasFit("leftLegABone1", "rightLegABone1"), "opposite paired limbs");
  assert.ok(!hasFit("leftLegABone1", "leftLegBBone1"), "separate limbs on same side");
  assert.ok(!hasFit("trunk", "leftLegABone2"), "distal limb bone hitting trunk");
  assert.ok(!hasFit("trunk", "seg3"), "non-adjacent body segments");
});
