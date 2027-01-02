import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertPartColorChange } from "../../internal/test/parts/assertPartColorChange";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFaceMask } from "./AutoMovieArchetypeFaceMask";

test("applies the selected finish to the drawn parts at both detail levels", () =>
  assertPartColorChange((color) => AutoMovieArchetypeFaceMask.part({ kind: "respirator", colors: { shell: color } })));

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
    const wire = site("mask", "noseBridge").at;
    assertTriple(wire, [0, 0.06 + 0.03 * Math.sqrt(3), 0.031], "wire", 1e-3);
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
    readObjects({ mask: AutoMovieArchetypeFaceMask.part(measurements) }, ({ site }) => {
      const cup = kind === "respirator";
      for (const [id, x, y] of [
        ["leftLoopUpper", cup ? 0.054 : 0.09, 0.135],
        ["rightLoopUpper", cup ? -0.054 : -0.09, 0.135],
        ["leftLoopLower", cup ? 0.072 : 0.09, 0.03],
        ["rightLoopLower", cup ? -0.072 : -0.09, 0.03],
      ] as const) {
        assertTriple(site("mask", id).at, [x, y, 0], id);
      }
      if (cup) {
        const wire = site("mask", "noseBridge").at;
        assert.ok(Math.abs(wire[0]) < 1e-4, `wire x ${wire[0]}`);
        assert.ok(wire[1] > 0.11 && wire[1] < 0.14, `wire y ${wire[1]}`);
        assert.ok(wire[2] > 0.03 && wire[2] < 0.05, `wire z ${wire[2]}`);
      }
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
    assertTriple(site("flat", "noseBridge").at, [0, 0.099, 0.004], "flat", 1e-3);
    assertTriple(site("seam", "noseBridge").at, [0, 0.099, 0.033], "seam", 1e-3);
    assertTriple(site("thick", "noseBridge").at, [0, 0.0985, 0.006], "thicker shell", 1e-3);
  });
});

test("rejects zero mass and depth thinner than cloth", () => {
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFaceMask.part({ kind: "cloth", kg: 0 }) }, ({ weigh }) => weigh("bad")),
    /positive totalKg/,
  );
  assert.throws(
    () => readObjects({ bad: AutoMovieArchetypeFaceMask.part({ kind: "cloth", depth: 0.001 }) }, ({ weigh }) => weigh("bad")),
    /wall as thick/,
  );
});
