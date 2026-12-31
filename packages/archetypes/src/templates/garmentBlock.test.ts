import assert from "node:assert/strict";
import { test } from "vitest";

import { cutGarment } from "../internal/test/archetypes/cutGarment";
import { draftGarmentForTest } from "../internal/test/archetypes/draftGarmentForTest";
import { AutoMovieArchetypeGarmentMeasure } from "../primitives/garment/AutoMovieArchetypeGarmentMeasure";
import { AutoMovieArchetypeGarmentBlock } from "./AutoMovieArchetypeGarmentBlock";

test("garment block drafts symbolic bodice arcs, ease, side seams and figure limits", () => {
  const chest = AutoMovieArchetypeGarmentMeasure.section("chest");
  const ease = AutoMovieArchetypeGarmentMeasure.product([
    0.04,
    AutoMovieArchetypeGarmentMeasure.section("chest"),
  ]);
  const bodice = AutoMovieArchetypeGarmentBlock.bodice({
    id: "bodice",
    front: chest,
    back: chest,
    ease,
    hem: 0.8,
    length: 0.5,
    allowance: 0.01,
    grain: { x: 0, y: 1 },
  });
  assert.deepEqual(bodice.pieces?.map(({ id }) => id), ["bodice.front", "bodice.back"]);
  assert.deepEqual(bodice.seams?.map(({ id }) => id), ["bodice.left", "bodice.right"]);
  assert.deepEqual(bodice.figures?.map(({ id }) => id), ["bodice.front.waist", "bodice.front.hem", "bodice.front.easeFloor", "bodice.front.width", "bodice.back.waist", "bodice.back.hem", "bodice.back.easeFloor", "bodice.back.width"]);
  const waist = bodice.figures?.[0]?.value;
  assert.ok(typeof waist === "object" && waist !== null && "type" in waist && waist.type === "sum");
  assert.ok(bodice.limits?.some(({ path }) => path === "bodice.front.waist"));
});

test("garment block cuts all seven reusable block forms", () => {
  const grain = { x: 0, y: 1 };
  const parts = [
    AutoMovieArchetypeGarmentBlock.bodice({
      id: "bodice",
      front: 0.5,
      back: 0.5,
      ease: 0.04,
      hem: 0.8,
      length: 0.5,
      grain,
      allowance: 0,
    }),
    AutoMovieArchetypeGarmentBlock.sleeve({
      id: "sleeve",
      measure: 0.3,
      ease: 0.03,
      hem: 0.25,
      length: 0.4,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.trouserLeg({
      id: "leg",
      measure: 0.4,
      ease: 0.04,
      hem: 0.3,
      length: 0.7,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.skirtGore({
      id: "gore",
      measure: 0.3,
      ease: 0.02,
      hem: 0.5,
      length: 0.6,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.collar({
      id: "collar",
      measure: 0.4,
      ease: 0.02,
      length: 0.08,
      grain,
      allowance: 0.005,
    }),
    AutoMovieArchetypeGarmentBlock.hood({
      id: "hood",
      measure: 0.5,
      ease: 0.05,
      hem: 0.4,
      length: 0.3,
      grain,
      allowance: 0.01,
    }),
    AutoMovieArchetypeGarmentBlock.digitStall({
      id: "digit",
      measure: 0.06,
      ease: 0.005,
      length: 0.08,
      grain,
      allowance: 0.003,
    }),
  ];
  const cut = cutGarment(draftGarmentForTest("blocks", 0.2, parts));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.pattern.panels.map(({ id }) => id),
    [
      "bodice.front",
      "bodice.back",
      "sleeve",
      "leg",
      "gore",
      "collar",
      "hood",
      "digit",
    ],
  );
});

test("garment block keeps a symbolic section without wearer for the compiler finding", () => {
  const block = AutoMovieArchetypeGarmentBlock.sleeve({
    id: "sleeve",
    measure: AutoMovieArchetypeGarmentMeasure.section("arm"),
    ease: 0.02,
    hem: 0.25,
    length: 0.4,
    grain: { x: 0, y: 1 },
    allowance: 0.01,
  });
  const cut = cutGarment(draftGarmentForTest("missing", 0.2, [block]));
  assert.equal(cut.success, false);
  if (!cut.success) assert.ok(cut.errors.length > 0);
});
