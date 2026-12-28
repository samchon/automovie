import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeFaceMask as FaceMask } from "./AutoMovieArchetypeFaceMask";

for (const detail of ["low", "high"] as const)
  for (const kg of [undefined, FaceMask.REFERENCE.cloth.mass])
    test(`weights both mask loops by the cord density at ${detail} detail with kg=${kg}`, () => {
      const read = (cordDensity: number) => {
        const part = FaceMask.part({ kind: "cloth", kg, build: { cordDensity } });
        const fixture = openPartFixture({ mask: A.use(part, { detail }) });
        try {
          const masses = requireArchetypeFixture(
            fixture.compiler.model.product({ target: "part-model", id: "mask" }, { type: "masses" }),
          );
          let loopLeft = 0;
          let loopRight = 0;
          let shell = 0;
          for (const [name, mass] of Object.entries(masses)) {
            if (name.startsWith("loopLeft:")) loopLeft += mass;
            else if (name.startsWith("loopRight:")) loopRight += mass;
            else if (name.startsWith("shell:")) shell += mass;
          }
          assert.ok(loopLeft > 0 && shell > 0);
          assert.equal(loopLeft, loopRight);
          const total = fixture.weigh("mask").mass;
          if (kg !== undefined) assert.ok(Math.abs(total - kg) < 1e-12);
          return { share: loopLeft / shell, shell, total };
        } finally {
          fixture.close();
        }
      };
      const before = read(0.3);
      const after = read(0.6);
      assert.deepEqual(read(0.3), before);
      assert.ok(Math.abs(after.share / before.share - 2) < 1e-12, JSON.stringify({ before, after }));
      if (kg === undefined) {
        assert.equal(after.shell, before.shell);
        assert.ok(after.total > before.total);
      }
    });

test.each(FaceMask.CHOICES.kind)(
  "declares a %s face mask with chin on y = 0 and all 10 handling sites",
  (kind) => {
    const ref = FaceMask.REFERENCE[kind];
    const part = FaceMask.part({ kind });
    assertObjectPart(part, {
      kg: ref.mass,
      size: [ref.width, ref.height, undefined],
      tolerance: 4e-3,
    });
    assert.deepEqual(Object.keys(part.sites!).sort(), [
      "chinEdge",
      "leftEarLoop",
      "leftLoopLower",
      "leftLoopUpper",
      "noseBridge",
      "rightEarLoop",
      "rightLoopLower",
      "rightLoopUpper",
      "topEdge",
      "wear",
    ]);
  },
);

test("supports yielding cloth shell and elastic ear loops", () => {
  const part = FaceMask.part({
    kind: "cloth",
    sheet: { fabric: { bending: 1e-4 }, source: "cotton" },
    elastic: { stretch: 5e2, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "elastic band" },
  });
  assertObjectPart(part, { kg: FaceMask.REFERENCE.cloth.mass, tolerance: 4e-3 });
  return readObjects({ mask: part }, ({ site }) => {
    assertTriple(site("mask", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("mask", "leftEarLoop").out, [1, 0, 0], "leftEarLoop out");
    assertTriple(site("mask", "rightEarLoop").out, [-1, 0, 0], "rightEarLoop out");
  });
});
