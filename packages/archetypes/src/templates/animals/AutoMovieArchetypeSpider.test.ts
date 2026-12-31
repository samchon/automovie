import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeSpider } from "./AutoMovieArchetypeSpider";

test("Spider selects a detailed abdomen without changing physical parts", () => {
  const spider = AutoMovieArchetypeSpider.part({ length: 0.06, massKg: AutoMovieArchetypeSpider.REFERENCE.mass });
  assertPartDualDetail({ spider });
  assertPartDetail(spider, {
    ports: ["base"],
    state: { abdomenJoint1: 20 },
    label: "Spider(+20)",
  });
  assertPartDetail(spider, {
    ports: ["base"],
    state: { abdomenJoint1: -20 },
    label: "Spider(-20)",
  });
});

test("Spider preserves its restored abdomen ball joint and supports custom builds and zero mass", () => {
  const defaultSpider = AutoMovieArchetypeSpider.part();
  assert.equal(defaultSpider.joins.abdomenJoint1?.type, "ball");

  const sixLegged = AutoMovieArchetypeSpider.part({
    length: 0.05,
    massKg: 0,
    build: { limbs: AutoMovieArchetypeSpider.BUILD.limbs.slice(1) },
  });
  assert.equal(sixLegged.totalKg, 0);
  assert.equal(sixLegged.joins.abdomenJoint1?.type, "ball");
  assert.equal(sixLegged.uses.leftLeg1Bone1, undefined);
  assert.ok(sixLegged.uses.leftLeg4Bone2 !== undefined);
});
