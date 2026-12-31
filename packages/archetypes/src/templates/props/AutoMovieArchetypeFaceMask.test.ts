import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import { AutoMovieArchetypeFaceMask } from "./AutoMovieArchetypeFaceMask";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeFaceMask.part({ kind: "respirator", colors: { shell: color } })));

for (const detail of ["low", "high"] as const)
  for (const kg of [undefined, AutoMovieArchetypeFaceMask.REFERENCE.cloth.mass])
    test(`weights both mask loops by the cord density at ${detail} detail with kg=${kg}`, () => {
      const read = (cordDensity: number) => {
        const part = AutoMovieArchetypeFaceMask.part({ kind: "cloth", kg, build: { cordDensity } });
        const fixture = openPartFixture({ mask: AutoMovieArchetypePart.use(part, { detail }) });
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

test.each(AutoMovieArchetypeFaceMask.CHOICES.kind)(
  "declares a %s face mask with chin on y = 0 and all 10 handling sites",
  (kind) => {
    const ref = AutoMovieArchetypeFaceMask.REFERENCE[kind];
    const part = AutoMovieArchetypeFaceMask.part({ kind });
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

test("anchors a respirator's loops at two unequal chords of its oval rim", () => {
  const mask = AutoMovieArchetypeFaceMask.part({
    kind: "respirator",
    width: 0.2,
    height: 0.12,
    depth: 0.06,
    thickness: 0.001,
    build: { loops: { upper: 0.8, lower: 0.1 }, wire: { width: 1, lean: 30, spread: 25 } },
  });
  readObjects({ mask }, ({ site }) => {
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      assertTriple(site("mask", side + "LoopUpper").at, [sign * 0.08, 0.096, 0], side);
      assertTriple(site("mask", side + "LoopLower").at, [sign * 0.06, 0.012, 0], side);
    }
    assertTriple(site("mask", "noseBridge").at, [0, 0.06 + 0.03 * Math.sqrt(3), 0.031], "wire");
  });
});

test("supports yielding cloth shell and elastic ear loops", () => {
  const part = AutoMovieArchetypeFaceMask.part({
    kind: "cloth",
    sheet: { fabric: { bending: 1e-4 }, source: "cotton" },
    elastic: { stretch: 5e2, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "elastic band" },
  });
  assertObjectPart(part, { kg: AutoMovieArchetypeFaceMask.REFERENCE.cloth.mass, tolerance: 4e-3 });
  return readObjects({ mask: part }, ({ site }) => {
    assertTriple(site("mask", "wear").out, [0, 0, -1], "wear out");
    assertTriple(site("mask", "leftEarLoop").out, [1, 0, 0], "leftEarLoop out");
    assertTriple(site("mask", "rightEarLoop").out, [-1, 0, 0], "rightEarLoop out");
  });
});

for (const kind of ["respirator", "pleatedSurgical"] as const)
  test(`anchors the ${kind} loops on the named sides at the authored levels`, () => {
    const measurements = {
      kind,
      width: 0.18,
      height: 0.15,
      depth: 0.05,
      thickness: 0.001,
      build: { loops: { upper: 0.9, lower: 0.2 }, wire: { width: 1, lean: 45, spread: 20 } },
    };
    const model = prepareArchetype(equipment.AutoMovieArchetypeFaceMask.create({
      ...AutoMovieArchetypeFaceMask.REFERENCE[kind],
      ...measurements,
    }));
    readObjects({ mask: AutoMovieArchetypeFaceMask.part(measurements) }, ({ site }) => {
      const cup = kind === "respirator";
      for (const [id, x, y] of [
        ["leftLoopUpper", cup ? 0.054 : 0.09, 0.135],
        ["rightLoopUpper", cup ? -0.054 : -0.09, 0.135],
        ["leftLoopLower", cup ? 0.072 : 0.09, 0.03],
        ["rightLoopLower", cup ? -0.072 : -0.09, 0.03],
      ] as const) {
        const anchor = model.site(id);
        assertTriple([anchor.x, anchor.y, anchor.z], [x, y, 0], id);
        assertTriple(site("mask", id).at, [x, y, 0], id);
      }
      if (cup)
        assertTriple(site("mask", "noseBridge").at,
          [0, 0.075 + 0.075 * Math.SQRT1_2, 0.001 + 0.05 * Math.SQRT1_2], "wire");
    });
  });

test("keeps the ear loop behind the selected flat or seamed mask", () => {
  const sizes = {
    width: 0.16, height: 0.1, depth: 0.04, thickness: 0.002, loopReach: 0.075,
    colors: { wire: "#b9c3cc", shell: "#b9daee", loops: "#bfbfbf" },
  };
  readObjects({
    flat: AutoMovieArchetypeFaceMask.part({ ...sizes, form: { shell: "flat" } }),
    seam: AutoMovieArchetypeFaceMask.part({ ...sizes, form: { shell: "seamed" }, depth: 0.06 }),
    thick: AutoMovieArchetypeFaceMask.part({ ...sizes, form: { shell: "flat" }, thickness: 0.003 }),
  }, ({ site }) => {
    assertTriple(site("flat", "leftEarLoop").at, [0.08, 0.05, -0.075], "left ear");
    assertTriple(site("flat", "noseBridge").at, [0, 0.099, 0.004], "flat");
    assertTriple(site("seam", "noseBridge").at, [0, 0.099, 0.033], "seam");
    assertTriple(site("thick", "noseBridge").at, [0, 0.0985, 0.006], "thicker shell");
  });
});
