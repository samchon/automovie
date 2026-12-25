import assert from "node:assert/strict";
import { AutoMovieCompiler } from "@automovie/compiler";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { humanAnthropometry } from "./humanAnthropometry";
import { humanFootSite } from "./humanFootSite";
import { humanMotionMeasure } from "./humanMotionMeasure";
import { humanParameterRig } from "./humanParameterRig";
import { humanPolygonBind } from "./humanPolygonBind";
import { humanRings } from "./humanRings";
import { humanHumanoid } from "./humanHumanoid";
import { humanSegmentGeometry } from "./humanSegmentGeometry";
import { humanSegmentLayout } from "./humanSegmentLayout";
import { humanSegmentProperties } from "./humanSegmentProperties";
import { humanSegments } from "./humanSegments";
import { humanJointTurns } from "./humanJointTurns";
import { overlappingParts } from "./overlappingParts";
import { placeHumanRig } from "./placeHumanRig";

test("an unstated tape rests on every stated one without preparing a skeleton", () => {
  const work: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") work.push(event.name);
    },
  });
  try {
    const parameters = structuredClone(HUMAN_TEST_PEOPLE.averageMan.params);
    delete parameters.body.anatomy.forearmCircumference;
    parameters.body.anatomy.calfCircumference = 360;
    const subject = { target: "human", id: "partial" } as const;
    const added = compiler.add({
      type: "human", id: subject.id, location: { file: "partial.ts", line: 1, column: 1 },
      parameters, prior: { type: "mass", massKg: 78, ageYears: 30 },
    });
    if (!added.success) assert.fail(JSON.stringify(added.errors));
    const forearm = compiler.model.product(subject, { type: "bodyMeasure", name: "forearmRadius" });
    const survey = compiler.model.product(subject, { type: "anthropometry" });
    assert.ok(forearm.success && survey.success && survey.value.forearmCircumference.type === "estimated");
    assert.ok(Math.abs(forearm.value - survey.value.forearmCircumference.value / 2000 / Math.PI) < 1e-12);
    const calf = compiler.model.product(subject, { type: "bodyMeasure", name: "shankRadius" });
    assert.ok(calf.success && Math.abs(calf.value - 0.36 / (2 * Math.PI)) < Number.EPSILON);
    assert.ok(!work.includes("human.parameterRig"));
  } finally {
    compiler.close();
  }
});

test("a measure that was filled in says once what the person did not state", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const subject = { target: "human", id: "sexless" } as const;
    const added = compiler.add({
      type: "human", id: subject.id, location: { file: "sexless.ts", line: 1, column: 1 },
      parameters: { body: { anatomy: { stature: 1700 } } },
    });
    if (!added.success) assert.fail(JSON.stringify(added.errors));
    for (const read of [
      compiler.model.product(subject, { type: "bodyMeasure", name: "headRadius" }),
      compiler.model.product(subject, { type: "bodyMeasure", name: "footLength" }),
      compiler.model.product(subject, { type: "tailorMeasurements" }),
    ]) {
      if (!read.success) assert.fail(JSON.stringify(read.errors));
      assert.equal(read.warnings?.filter(({ reason }) => reason.startsWith("The person's sex is not stated.")).length, 1);
    }
  } finally {
    compiler.close();
  }
});

test.each(["averageMan", "smallWoman", "unequalWoman"] as const)("a generated skeleton of the %s shares its derived tapes and T stations with motion and drawing", (name) => {
  const { mass, params } = HUMAN_TEST_PEOPLE[name];
  const { body, head, extremities } = structuredClone<typeof params>(params);
  assert.ok(extremities);
  delete body.anatomy.upperArmCircumference;
  delete body.anatomy.forearmCircumference;
  delete body.anatomy.inseam;
  delete body.anatomy.backNeckToWaist;
  delete body.anatomy.acrossBackShoulderWidth;
  delete body.anatomy.highHipCircumference;
  delete body.anatomy.chestBreadth;
  delete body.anatomy.chestDepth;
  delete body.anatomy.axillaryArmCircumference;
  const survey = humanAnthropometry(body.anatomy);
  assert.ok(survey.success);
  const placed = placeHumanRig({ body, head, extremities });
  assert.ok(placed.success, placed.success ? "" : JSON.stringify(placed.errors));
  const result = humanParameterRig(placed.value);
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { measures, skeleton, observations } = result.value;
  assert.equal(measures.stature, body.anatomy.stature);
  assert.equal(measures.chestCircumference, body.anatomy.chestCircumference);
  assert.equal(survey.value.chestBreadth.type, "missing");
  assert.equal(body.anatomy.chestBreadth, undefined);
  const motion = humanMotionMeasure(skeleton, survey.value, undefined, extremities,
    head.circumference, mass, measures);
  assert.ok(motion.success, motion.success ? "" : JSON.stringify(motion.errors));
  const compiler = new AutoMovieCompiler();
  try {
    const subject = { target: "human", id: "generated" } as const;
    const added = compiler.add({
      type: "human", id: subject.id, location: { file: "generated.ts", line: 1, column: 1 },
      parameters: { body, head, extremities }, massKg: mass,
    });
    if (!added.success) assert.fail(JSON.stringify(added.errors));
    const full = compiler.model.product(subject, { type: "measure" });
    if (!full.success) assert.fail(JSON.stringify(full.errors));
    assert.deepEqual(full.value, motion.value);
    for (const site of ["chestLeft", "chestRight", "backLeft", "backRight"] as const) {
      const surface = compiler.model.product(subject, { type: "site", site });
      if (!surface.success) assert.fail(JSON.stringify(surface.errors));
      assert.equal(surface.value.bone, "chest");
      const sign = site.startsWith("chest") ? 1 : -1;
      assert.ok(surface.value.normal.z * sign > 0 && surface.value.point.z * sign > 0);
      assert.ok(site.endsWith("Left") ? surface.value.point.x > 0 : surface.value.point.x < 0);
    }
    for (const site of ["face", "cheekLeft", "cheekRight", "forehead", "noseBridge", "nose", "mouth", "chin"] as const) {
      const surface = compiler.model.product(subject, { type: "site", site });
      if (!surface.success) assert.fail(JSON.stringify(surface.errors));
      const { bone, point, normal } = surface.value;
      assert.equal(bone, "head");
      assert.ok(point.z > 0 && normal.z > 0);
      if (site === "cheekLeft") assert.ok(point.x > 0);
      if (site === "cheekRight") assert.ok(point.x < 0);
    }
    for (const [site, carrier, direction, sign] of [
      ["headBack", "head", "z", -1], ["crown", "head", "y", 1], ["earRight", "head", "x", -1],
      ["neckLeft", "neck", "x", 1], ["nape", "neck", "z", -1], ["throat", "neck", "z", 1],
      ["back", "chest", "z", -1], ["ribsRight", "spine", "x", -1], ["kidneyLeft", "spine", "z", -1],
      ["groin", "hips", "z", 1], ["footTopLeft", "leftFoot", "y", 1], ["upperArmRight", "rightUpperArm", "y", 1],
      ["calfLeft", "leftLowerLeg", "z", -1], ["shinRight", "rightLowerLeg", "z", 1],
      ["fistLeft", "leftHand", "x", 1], ["fistRight", "rightHand", "x", -1],
    ] as const) {
      const surface = compiler.model.product(subject, { type: "site", site });
      if (!surface.success) assert.fail(JSON.stringify(surface.errors));
      const { bone, normal, forward } = surface.value;
      assert.equal(bone, carrier, site);
      assert.ok(normal[direction] * sign > 0, site);
      assert.ok(Math.abs(normal.x * forward.x + normal.y * forward.y + normal.z * forward.z) < 1e-12, site);
    }
    for (const site of ["shoulderLeft", "shoulderRight"] as const) {
      const surface = compiler.model.product(subject, { type: "site", site });
      if (!surface.success) assert.fail(JSON.stringify(surface.errors));
      const { bone, point, normal, forward } = surface.value;
      assert.equal(bone, "chest");
      assert.ok(site === "shoulderLeft" ? point.x > 0 : point.x < 0);
      assert.ok(point.y > 0 && normal.y > 0 && forward.z > 0);
      assert.ok(Math.abs(normal.x * forward.x + normal.y * forward.y + normal.z * forward.z) < 1e-12);
    }
  } finally {
    compiler.close();
  }
  const drawing = humanPolygonBind(skeleton, observations);
  assert.ok(drawing.success, drawing.success ? "" : JSON.stringify(drawing.errors));
  const arm = drawing.value.find((bone) => bone.bone === "leftUpperArm")!;
  assert.equal(arm.radius, motion.value.upperArmRadius);
  assert.equal(arm.position[1], motion.value.shoulderHeight);
  assert.equal(drawing.value.find((bone) => bone.bone === "chest")!.section!.breadth,
    motion.value.chestBreadth);
  const rings = humanRings(drawing.value);
  assert.ok(rings.success, rings.success ? "" : JSON.stringify(rings.errors));
  for (const site of ["heelLeft", "heelRight", "instepLeft", "instepRight"] as const) {
    const foot = humanFootSite({ site, observations });
    assert.ok(foot.success, foot.success ? "" : JSON.stringify(foot.errors));
  }
  const person = humanHumanoid(skeleton);
  const geometry = humanSegmentGeometry({
    layout: humanSegmentLayout(person), joints: person.joints,
    bones: drawing.value, modules: rings.value.modules,
  });
  assert.ok(geometry.success, geometry.success ? "" : JSON.stringify(geometry.errors));
  const properties = humanSegmentProperties(geometry.value);
  assert.ok(properties.success, properties.success ? "" : JSON.stringify(properties.errors));
  const distributed = humanSegments(properties.value, { total: mass, parts: new Map() });
  assert.ok(distributed.success, distributed.success ? "" : JSON.stringify(distributed.errors));
  // The root of an arm lies in the trunk below the chest, and that of a thumb at the wrist.
  const overlaps = new Set(overlappingParts(
    geometry.value.map(({ carrier, shapes }) => ({ ...carrier, shapes })), humanJointTurns,
  ).map(({ a, b }) => `${a}/${b}`));
  for (const pair of ["spine/leftUpperArm", "leftLowerArm/leftThumbMetacarpal", "spine/rightUpperArm", "rightLowerArm/rightThumbMetacarpal"])
    assert.ok(overlaps.has(pair), pair);
  // The solids of the two sides are mirrored, so their overlaps are too.
  for (const pair of overlaps) {
    const [a, b] = pair.replace(/left|right/gu, (side) => (side === "left" ? "right" : "left")).split("/");
    assert.ok(overlaps.has(`${a}/${b}`) || overlaps.has(`${b}/${a}`), pair);
  }
  const total = distributed.value.segments.reduce((sum, segment) => sum + segment.mass, 0);
  assert.ok(Math.abs(total - mass) < 1e-12);
  // An explicit survey still needs its own complete calipers.
  assert.equal(humanPolygonBind(skeleton, observations.map((item) =>
    item.joint === "chest" ? { ...item, section: undefined } : item)).success, false);
});
