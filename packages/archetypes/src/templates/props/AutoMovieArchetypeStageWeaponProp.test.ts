import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageWeaponProp } from "./AutoMovieArchetypeStageWeaponProp";

test.each(AutoMovieArchetypeStageWeaponProp.KINDS)(
  "stands a %s padded shafted weapon at its reference height and mass",
  (kind) => {
    const ref = AutoMovieArchetypeStageWeaponProp.REFERENCE[kind];
    const part = AutoMovieArchetypeStageWeaponProp.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [undefined, ref.height, undefined],
      tolerance: 2e-3,
    });
  },
);

test("exposes halberd edge and rear, sideBlade sideEdge, and hinged flail links", () => {
  const halberd = AutoMovieArchetypeStageWeaponProp.part({ kind: "halberd" });
  assert.deepEqual(Object.keys(halberd.sites!).sort(), ["edge", "grip", "rear", "tip"]);

  const sideBlade = AutoMovieArchetypeStageWeaponProp.part({ kind: "sideBlade" });
  assert.ok("sideEdge" in sideBlade.sites!);

  const flail = AutoMovieArchetypeStageWeaponProp.part({ kind: "linked" });
  assert.deepEqual(Object.keys(flail.sites!).sort(), ["end", "grip"]);
  return readObjects({ flail }, ({ site }) => {
    const rest = site("flail", "end").at;
    assertTriple(rest, [0, AutoMovieArchetypeStageWeaponProp.REFERENCE.linked.height, 0], "flail rest");
    const bent = site("flail", "end", { link: 90 }).at;
    assert.ok(Math.abs(bent[0] - rest[0]) > 0.2, "link hinge swings the ball");
  });
});

test("places measured ornaments and grips on each shaft profile", () =>
  readObjects({
    pole: AutoMovieArchetypeStageWeaponProp.part({
      kind: "halberd", height: 1.8, shaftDiameter: 0.035, shaftLength: 1.35, headLength: 0.45,
      headWidth: 0.075, headDepth: 0.025, form: { axe: true },
      axe: { droop: 0.2 }, axeLength: 0.3, axeReach: 0.32, axeHeight: 1.52, hookReach: 0.14,
    }),
    hammer: AutoMovieArchetypeStageWeaponProp.part({
      kind: "offsetHammer", height: 0.85, headLength: 0.12, headWidth: 0.24,
      headOffset: 0.05, gripHeight: 0.27, gripLength: 0.16,
    }),
    blade: AutoMovieArchetypeStageWeaponProp.part({
      kind: "sideBlade", height: 1.6, shaftLength: 1.1, headLength: 0.5,
      gripLower: 0.28, gripUpper: 0.78, sideReach: 0.18, sideLength: 0.24,
    }),
    linked: AutoMovieArchetypeStageWeaponProp.part({ kind: "linked", height: 1.05, linkDiameter: 0.014 }),
  }, ({ site }) => {
    assertTriple(site("pole", "edge").at, [0.32, 1.52, 0], "side edge");
    const rear = site("pole", "rear").at;
    assertTriple([rear[0], rear[1], 0], [-0.14, 1.46, 0], "hook");
    assert.ok(Math.abs(rear[2]) <= 0.0125 + 1e-9, "hook depth");
    assertTriple(site("hammer", "face").at, [0.17, 0.79, 0], "offset face");
    assertTriple(site("hammer", "grip").at, [0, 0.27, 0], "handle");
    assertTriple(site("blade", "lowerGrip").at, [0, 0.28, 0], "lower hold");
    assertTriple(site("blade", "upperGrip").at, [0, 0.78, 0], "upper hold");
    assertTriple(site("blade", "sideEdge").at, [0.1692, 1.1504, 0], "short edge");
    assertTriple(site("linked", "end").at, [0, 1.05, 0], "linked end");
  }));
