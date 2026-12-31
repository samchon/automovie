import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeBowlingPin } from "../../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { declareStandingBodies } from "../../part-templates/declareStandingBodies";
import { passedOn } from "../../part-templates/mechanism/passedOn";
import { zeroOrMore } from "../../part-templates/zeroOrMore";
import { assertObjectPart } from "../parts/assertObjectPart";
import { assertHighDetailKeeps } from "./assertHighDetailKeeps";
import { assertPartDetail } from "./assertPartDetail";
import { assertPartDualDetail } from "./assertPartDualDetail";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

test("Share profile bevel and travel declarations without introducing local solves: compare a bound pin to a specimen", () => {
  const inch = 0.0254;
  const specimen = AutoMovieArchetypeBowlingPin.create({
    sizes: "specimen", mass: 1.55, height: 15 * inch, baseDiameter: 2.031 * inch,
    bellyHeight: 5 * inch, bellyDiameter: 4.766 * inch,
    neckHeight: 11 * inch, neckDiameter: 1.797 * inch, headDiameter: 2.546 * inch,
  });
  const fixture = openPartFixture({
    pin: AutoMovieArchetypePart.use(AutoMovieArchetypeBowlingPin.part({ bellyHeight: { dimension: "centre" }, neckHeight: 11 * inch, massKg: 1.55 }), {
      draw: { family: "rack", units: { centre: "m" }, fixed: { centre: 5 * inch } },
    }),
  });
  try {
    const sites = requireArchetypeFixture(
      archetypeFamilyCompiler.model.product(specimen, { type: "affordances" }),
    );
    assert.equal(sites.find(({ id }) => id === "belly")!.frame.translation.y, 5 * inch);
    assert.equal(fixture.port("pin", "grip").at[1], 5 * inch);
    const extent = requireArchetypeFixture(
      archetypeFamilyCompiler.model.product(specimen, { type: "restExtent" }),
    );
    assert.ok(extent !== null);
    for (const bounds of [extent, fixture.extent("pin")]) {
      assert.ok(Math.abs(bounds.min.y) < 1e-9);
      assert.ok(Math.abs(bounds.max.y - 15 * inch) < 1e-9);
    }
  } finally {
    fixture.close();
  }
});

for (const count of [8, 16])
  test(`Share profile bevel and travel declarations without introducing local solves: ${count} pins`, () => {
    const scans = vi.spyOn(Array.prototype, "findIndex");
    try {
      for (let i = 1; i <= count; ++i) {
        const inch = 0.0254 * (1 + i / 32);
        const sizes = {
          height: 15 * inch, headDiameter: 2.546 * inch,
          baseDiameter: 2.031 * inch, bellyDiameter: 4.766 * inch,
          bellyHeight: 4.5 * inch, neckHeight: 10 * inch, neckDiameter: 1.797 * inch,
        };
        const model = AutoMovieArchetypeBowlingPin.create({ sizes: "specimen", ...sizes, mass: 1.55 });
        assert.deepEqual(model.parts.map(({ id }) => id),
          ["foot", "lower-band", "neck", "upper-band", "head", "crown"]);
        const part = AutoMovieArchetypeBowlingPin.part(sizes);
        for (const [key, row, y, diameter] of [
          ["foot", 1, 0.75, 2.828], ["foot", 4, 4.5, 4.766],
          ["lowerBand", 0, 9.375, 1.965], ["neck", 0, 10, 1.797],
          ["upperBand", 0, 10.875, 1.87], ["head", 0, 11.75, 2.094],
          ["head", 2, 13.5, 2.547], ["head", 3, 13.727, 2.546],
        ] as const) {
          const leaf = part.uses[`pin/${key}`]!.part;
          assert.ok(leaf.type === "leaf" && leaf.element.shape.type === "tube");
          const station = leaf.element.shape.stations[row]!;
          assert.ok(typeof station.y === "number" && typeof station.outer === "number");
          assert.ok(Math.abs(station.y - y * inch) < 1e-14);
          assert.ok(Math.abs(2 * station.outer - diameter * inch) < 1e-14);
        }
      }
      const searches = scans.mock.contexts.filter((rows) =>
        Array.isArray(rows) && rows.length === 4 &&
        typeof rows[0] === "object" && rows[0] !== null &&
        ("listed" in rows[0] || "from" in rows[0]),
      );
      assert.equal(searches.length, 0);
    } finally {
      scans.mockRestore();
    }
  });

function block(height?: number): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.2 },
      weight: { type: "measured", kg: 1 },
      material: "wood",
      color: "#997733",
    },
    ports: {
      base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
    },
    ...(height === undefined ? {} : {
      drawing: {
        type: "revolve" as const,
        profile: [
          { x: 0.08, y: -height / 2 },
          { x: 0.1, y: 0 },
          { x: 0.08, y: height / 2 },
        ],
      },
    }),
  });
}

function component(height: number): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(block(height)) },
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    joins: {},
  });
}

test("rejects a taller drawing even when the physical extent is unchanged", () => {
  assertHighDetailKeeps({ fitted: component(0.1) });
  assert.throws(() => assertHighDetailKeeps({ stretched: component(0.2) }), /drawn .* min y/);
});

/** A slab with a grip only while its lid is open and a hook only while it has a rail. */
function bracket(lid: number, rail: number): IAutoMoviePartAssembly {
  const point = { type: "point" } as const;
  return passedOn(
    declareStandingBodies({
      base: "body",
      bodies: {
        body: {
          solids: {
            slab: {
              shape: { type: "box", width: 0.2, height: 0.1, depth: 0.2 },
              material: "wood",
              color: "#997733",
              weight: { type: "measured", kg: 1 },
            },
          },
          sites: {
            top: { at: [0, 0.05, 0], surface: point },
            grip: { at: [0.1, 0, 0], surface: point, when: { axis: "lid", option: "open" } },
            hook: { at: [-0.1, 0, 0], surface: point, when: { axis: "rail", option: "fitted" } },
          },
        },
      },
    }),
    {
      bindings: { lidOpening: lid, railLength: rail },
      draw: {
        family: "bracket",
        units: { lidOpening: "m", railLength: "m" },
        unseeded: "midpoint",
        choices: {
          lid: zeroOrMore("lidOpening", "m", { zero: "shut", more: "open" }, "A test lid."),
          rail: zeroOrMore("railLength", "m", { zero: "bare", more: "fitted" }, "A test rail."),
        },
      },
    },
  );
}

test("rejects a missing port unless the test names it, beside a choice that leaves out another", () => {
  const absent = { bracket: ["grip"] };
  const keeps = (lid: number, rail: number, left?: Readonly<Record<string, readonly string[]>>) =>
    () => assertHighDetailKeeps({ bracket: bracket(lid, rail) }, undefined, left);
  keeps(1, 1)();
  keeps(0, 1, absent)();
  assert.throws(keeps(0, 1), /Unknown public port "grip"/);
  // Both details lack the hook alike, and the lid is a choice of the same use.
  assert.throws(keeps(0, 0, absent), /Unknown public port "hook"/);
  assert.throws(keeps(1, 1, absent), /bracket has a port that its inputs leave out/);
  assert.throws(keeps(0, 1, { bracket: ["grip", "handle"] }), /bracket declares no port handle/);
});

test("rejects identical root leaves with different low and high model ids", () => {
  assertPartDetail(block(0.1));
  assert.throws(() => assertPartDetail(block()), /richer geometry/);
  assert.throws(() => assertPartDetail(block(0.2)), /drawn .* min y/);
});

test("measures the dressed object even when both physical models have the expected foot", () => {
  const expected = { kg: 1, foot: -0.05, size: [0.2, 0.1, 0.2] } as const;
  assertObjectPart(component(0.1), expected);
  assert.throws(() => assertObjectPart(component(0.2), expected), /drawn .* min y/);
});

test("registers one pair of models per part in the dual detail check", () => {
  for (const count of [2, 4]) {
    let reads = 0;
    const parts: Record<string, IAutoMoviePartAssembly> = {};
    for (let i = 0; i < count; ++i) {
      const part = component(0.1);
      Object.defineProperty(parts, `sample${i}`, {
        enumerable: true,
        get: () => {
          ++reads;
          return part;
        },
      });
    }
    assertPartDualDetail(parts);
    assert.equal(reads, count);
  }
});
