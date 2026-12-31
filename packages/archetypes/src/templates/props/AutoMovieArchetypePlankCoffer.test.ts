import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePlankCoffer } from "./AutoMovieArchetypePlankCoffer";

test("raises a coffer's lid from the chest to its stop", () => {
  assertObjectPart(AutoMovieArchetypePlankCoffer.part(), { kg: 1, size: [0.5, 0.4, 0.3] });
  readObjects({ coffer: AutoMovieArchetypePlankCoffer.part() }, ({ site }) => {
    // The chest is 0.85 of the height and 0.9 of the depth, and the lid turns at its back edge.
    assertTriple(site("coffer", "top").at, [0, 0.4, 0], "shut");
    assertTriple(site("coffer", "top", { lid: 90 }).at, [0, 0.34 + 0.135, -0.135 - 0.06], "open");
    // The grip lies 28.5 cm before the hinge and 2.1 cm over it.
    const back: number = Math.sin(Math.PI / 12);
    const up: number = Math.cos(Math.PI / 12);
    assertTriple(
      site("coffer", "lidGrip", { lid: 105 }).at,
      [0, 0.34 + 0.285 * up - 0.021 * back, -0.135 - 0.285 * back - 0.021 * up],
      "front edge at the stop",
    );
    assertTriple(site("coffer", "inside", { lid: 105 }).at, [0, 0.018, 0], "floor");
  });
});

test("carries another lid on the same hinge", () => {
  const lid = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.5, height: 0.02, depth: 0.3 },
      material: "iron",
      weight: { type: "measured", kg: 5 },
    },
    ports: { base: { frame: { xyz: [0, -0.01, -0.135], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    sites: {
      grip: { frame: { xyz: [0, 0, 0.15], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      top: { frame: { xyz: [0, 0.01, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
    },
  });
  readObjects({ own: AutoMovieArchetypePlankCoffer.part({ lid }), plain: AutoMovieArchetypePlankCoffer.part({ height: 0.4 }) }, (read) => {
    assertTriple(read.site("own", "top").at, [0, 0.36, 0], "shut");
    assertTriple(read.site("own", "lidGrip", { lid: 90 }).at, [0, 0.34 + 0.285, -0.145], "open");
    // The chest alone is of beech: a floor and four walls of 18 mm.
    const chest: number = 0.47 * 0.34 * 0.27 - (0.47 - 0.036) * (0.34 - 0.018) * (0.27 - 0.036);
    assert.ok(Math.abs(read.weigh("own").mass - 5 - 800 * chest) <= 1e-6);
    assert.ok(read.weigh("plain").mass > 800 * chest);
  });
});

test("builds colored plank courses when build.courses is specified", () => {
  const coffer = AutoMovieArchetypePlankCoffer.part({
    width: 0.5,
    height: 0.4,
    depth: 0.3,
    kg: 1,
    build: { courses: 2, lid: 0.08, opening: 90 },
    colors: { planks: ["#111111", "#222222"] },
  });
  assert.ok(coffer.uses["plank-0"] && coffer.uses["plank-1"]);
  assert.ok(coffer.uses["plank-rear-0"] && coffer.uses["plank-rear-1"]);
  const p0 = coffer.uses["plank-0"].part;
  const p1 = coffer.uses["plank-1"].part;
  assert.ok(p0?.type === "leaf" && p0.element.color === "#111111");
  assert.ok(p1?.type === "leaf" && p1.element.color === "#222222");
});
