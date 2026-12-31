import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { quantity } from "../../internal/templates/props-equipment/authored-measures/quantity";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeNecklace } from "./AutoMovieArchetypeNecklace";

test.each(AutoMovieArchetypeNecklace.KINDS)(
  "declares a %s necklace lying in XZ at its published mass and sites",
  (kind) => {
    const mass = kind === "chain" ? 0.025 : 0.503;
    const disc = kind === "chain" ? 0.012 : 0.0806;
    const part = AutoMovieArchetypeNecklace.part({ kind });
    assertObjectPart(part, {
      kg: mass,
      foot: -0.5 * disc,
      bare: kind === "chain" ? ["clasp"] : undefined,
      tolerance: 2e-3,
    });
    assert.deepEqual(
      Object.keys(part.sites!).sort(),
      ["face", "leftGrip", "mouth", "rightGrip", "wear"],
    );
  },
);

test("supports yielding cord matter and forward wear/face sockets", () => {
  const mass = 0.503;
  const disc = 0.0806;
  const part = AutoMovieArchetypeNecklace.part({
    kind: "ribbon",
    matter: { stretch: 1e3, bend: 1e-4, twist: 1e-4, damping: 0.05, source: "silk ribbon" },
  });
  assertObjectPart(part, { kg: mass, foot: -0.5 * disc, tolerance: 2e-3 });
  return readObjects({ neck: part }, ({ site }) => {
    assertTriple(site("neck", "wear").at, [0, 0, 0], "wear");
    assertTriple(site("neck", "wear").out, [0, 0, 1], "wear out");
    assertTriple(site("neck", "face").out, [0, 0, 1], "face out");
  });
});

test("solves the same ellipse for numeric and bound perimeter and breadth at both details", () => {
  const numeric = portSites(AutoMovieArchetypeNecklace.part({ kind: "chain", length: 0.5, breadth: 0.2 }));
  const bound = portSites(
    AutoMovieArchetypeNecklace.part({
      kind: "chain",
      length: quantity("perimeter"),
      breadth: quantity("width"),
    }),
  );
  const draw = {
    family: "necklace",
    units: { perimeter: "m", width: "m" },
    fixed: { perimeter: 0.5, width: 0.2 },
  } as const;
  const fixture = openPartFixture({
    numericLow: { part: numeric, detail: "low" },
    numericHigh: { part: numeric, detail: "high" },
    boundLow: { part: bound, detail: "low", draw },
    boundHigh: { part: bound, detail: "high", draw },
  });
  try {
    for (const detail of ["Low", "High"] as const) {
      const a = `numeric${detail}`;
      const b = `bound${detail}`;
      assert.deepEqual(fixture.extent(b), fixture.extent(a), `${detail} extent`);
      for (const name of ["wear", "mouth", "face", "leftGrip", "rightGrip"] as const) {
        assert.deepEqual(
          fixture.port(b, `site:${name}`),
          fixture.port(a, `site:${name}`),
          `${detail} ${name}`,
        );
      }
      const sitesA = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: a },
          { type: "affordances" },
        ),
      );
      const sitesB = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: b },
          { type: "affordances" },
        ),
      );
      assert.deepEqual(sitesB, sitesA, `${detail} affordances`);
      const mouth = sitesA.find((site) => site.id === "mouth");
      assert.ok(mouth !== undefined && mouth.surface?.type === "patch" && mouth.surface.outline.length === 4);
      const zs = mouth.surface.outline.map(({ z }) => z);
      const mouthDepth = Math.max(...zs) - Math.min(...zs);
      const thread = AutoMovieArchetypeNecklace.SIZES.chain.thread!;
      const disc = 0.012;
      // For a = 0.10 m and perimeter 0.50 m, exact semi-depth b is ~0.05604 m (not 0.5/pi - 0.1 = 0.05915 m).
      const semiDepth = (mouthDepth + 2 * thread) / 2;
      const aSemi = 0.1;
      const ratio = (aSemi - semiDepth) / (aSemi + semiDepth);
      const h = ratio * ratio;
      const solvedPerimeter =
        Math.PI * (aSemi + semiDepth) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
      assert.ok(
        Math.abs(solvedPerimeter - 0.5) <= 5e-4,
        `solved semi-depth ${semiDepth} gives perimeter ${solvedPerimeter}`,
      );
      const faceZ = fixture.port(a, "site:face").at[2];
      assert.ok(
        Math.abs(faceZ - (2 * semiDepth + 0.5 * disc)) <= 1e-9,
        `pendant face Z ${faceZ} matches solved semi-depth ${semiDepth}`,
      );
    }
    const joints = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "numericLow" },
        { type: "joints" },
      ),
    );
    assert.equal(joints.length, 1, "chain necklace has one clasp joint");
    const [clasp] = joints;
    assert.ok(clasp !== undefined && clasp.axes.length === 1, "clasp has one hinge axis");
    const [claspAxis] = clasp.axes;
    assert.ok(claspAxis !== undefined && claspAxis.range !== null, "clasp has a bounded range");
    assert.deepEqual(claspAxis.range, [0, AutoMovieArchetypeNecklace.FORMS.chain.clasp!.opening]);
    const reader = requireArchetypeFixture(
      fixture.compiler.parts.prepare("numericLow", { ports: [], controls: ["clasp"] }),
    );
    try {
      const posed = requireArchetypeFixture(
        reader.pose({ clasp: AutoMovieArchetypeNecklace.FORMS.chain.clasp!.opening }),
      );
      assert.equal(posed.values["clasp"], AutoMovieArchetypeNecklace.FORMS.chain.clasp!.opening);
    } finally {
      reader.close();
    }
  } finally {
    fixture.close();
  }
});

test("reports a perimeter shorter than twice the breadth instead of clamping the ellipse", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const taken = compiler.parts.replace([
      AutoMovieArchetypePart.model("tooShortNumeric", AutoMovieArchetypePart.use(AutoMovieArchetypeNecklace.part({ kind: "chain", length: 0.35, breadth: 0.2 }))),
      AutoMovieArchetypePart.model(
        "tooShortBound",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypeNecklace.part({
            kind: "chain",
            length: quantity("perimeter"),
            breadth: quantity("width"),
          }),
          {
            draw: {
              family: "necklace",
              units: { perimeter: "m", width: "m" },
              fixed: { perimeter: 0.35, width: 0.2 },
            },
          },
        ),
      ),
    ]);
    assert.ok(taken.success);
    for (const id of ["tooShortNumeric", "tooShortBound"] as const) {
      const compiled = compiler.model.product(
        { type: "reference", target: "part-model", id },
        { type: "restExtent" },
      );
      assert.ok(!compiled.success, `${id}: expected dimension finding for perimeter < 2 * breadth`);
      assert.ok(compiled.errors.length > 0, `${id}: expected errors`);
    }
  } finally {
    compiler.close();
  }
});

test("moves the clasp hinge with the chosen body and weighs the pendant thickness", () => {
  const chain = {
    kind: "chain", length: 0.5, breadth: 0.2, claspLength: 0.02,
    form: { clasp: { body: 0.15, gate: 0.05, hinge: -0.25, tip: 0.4, opening: 50 } },
  } as const;
  readObjects({
    thin: AutoMovieArchetypeNecklace.part({ ...chain, discThickness: 0.001 }),
    thick: AutoMovieArchetypeNecklace.part({ ...chain, discThickness: 0.003 }),
  }, ({ port, weigh }) => {
    assertTriple(port("thin", "joint:clasp").at, [-0.005, 0.003, 0], "hinge");
    assert.ok(weigh("thick").mass > weigh("thin").mass);
  });
});
