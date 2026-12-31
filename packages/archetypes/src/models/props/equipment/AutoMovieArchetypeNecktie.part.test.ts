import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeNecktie } from "./AutoMovieArchetypeNecktie";

test.each(AutoMovieArchetypeNecktie.CHOICES.kind)(
  "stands a %s on y = 0 at its reference mass",
  (kind) => {
    const part = AutoMovieArchetypeNecktie.part({ kind } as AutoMovieArchetypeNecktie.IPartParams);
    assertObjectPart(part, {
      kg: AutoMovieArchetypeNecktie.REFERENCE[kind].mass,
      tolerance: 2e-3,
    });
  },
);

test("slides the necktie knot and blades down by knotDrop and supports yielding cloth/collar", () => {
  const tie = AutoMovieArchetypeNecktie.part({
    kind: "necktie",
    sheet: { fabric: { bending: 1e-4 }, source: "silk" },
    collar: { stretch: 1e3, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "silk collar" },
  });
  assertObjectPart(tie, { kg: AutoMovieArchetypeNecktie.REFERENCE.necktie.mass, tolerance: 2e-3 });
  assert.deepEqual(Object.keys(tie.sites!).sort(), ["knot", "narrowBlade", "wear", "wideBlade"]);
  return readObjects({ tie }, ({ site }) => {
    const restKnot = site("tie", "knot").at;
    const dropped = site("tie", "knot", { knotDrop: AutoMovieArchetypeNecktie.REFERENCE.necktie.knotDrop }).at;
    assertTriple(
      dropped,
      [restKnot[0], restKnot[1] - AutoMovieArchetypeNecktie.REFERENCE.necktie.knotDrop, restKnot[2]],
      "knot dropped",
    );
  });
});

test("separates the two blade ends and places the bow grips at the wing tips", () =>
  readObjects({
    long: AutoMovieArchetypeNecktie.part({
      kind: "necktie", length: 0.52, bladeWidth: 0.08, tailWidth: 0.035, thickness: 0.002,
      knotSize: 0.04, knotBase: 0.024, tailRise: 0.09, collarRadius: 0.07,
    }),
    bow: AutoMovieArchetypeNecktie.part({
      kind: "bowtie", wingHeight: 0.06, wingSpan: 0.14, knotHeight: 0.032,
      wingNeck: 0.016, collarRadius: 0.065, thickness: 0.003,
    }),
  }, ({ site }) => {
    assertTriple(site("long", "wideBlade").at, [0, 0.052, 0.001], "wide end");
    assertTriple(site("long", "narrowBlade").at, [0, 0.102, -0.003], "tail");
    assertTriple(site("long", "wear").at, [0, 0.5, -0.07], "neck");
    assertTriple(site("bow", "wear").at, [0, 0.03, -0.068], "bow collar");
    assertTriple(site("bow", "leftWingGrip").at, [0.07, 0.03, 0], "left wing");
    assertTriple(site("bow", "rightWingGrip").at, [-0.07, 0.03, 0], "right wing");
  }));
