import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeInstrumentAccessory } from "./AutoMovieArchetypeInstrumentAccessory";

// A band of 3 mm round a clear span of half a metre.
test("arches the guitar strap part over its span", () =>
  assertObjectPart(AutoMovieArchetypeInstrumentAccessory.part({ kind: "guitarStrap" }), {
    kg: 0.12,
    size: [0.506, 0.453, 0.05],
    tolerance: 1e-4,
  }));

test("follows a guitar strap from both narrow tabs to the padded crown", () => {
  const strap = AutoMovieArchetypeInstrumentAccessory.part({
    kind: "guitarStrap", span: 0.6, drop: 0.4, thickness: 0.004, width: 0.06,
  });
  const fixture = openPartFixture({ strap: { part: strap, detail: "high" } });
  try {
    const model = { type: "reference", target: "part-model", id: "strap" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(model, { type: "scene" }));
    const band = scene.parts.find(({ id }) => id.includes("band"));
    assert.ok(band && band.geometry.type === "mesh");
    const p = band.geometry.mesh.positions;
    const atTab = [0, 0];
    let crown = 0;
    let width = 0;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i]!;
      const y = p[i + 1]!;
      const z = Math.abs(p[i + 2]!);
      if (Math.abs(y) < 1e-8) {
        const side = x < 0 ? 0 : 1;
        atTab[side] = Math.max(atTab[side]!, z);
      }
      if (Math.abs(x) < 1e-8) {
        crown = Math.max(crown, y);
        width = Math.max(width, z);
      }
    }
    // 78% wide at the tabs. The shoulder pad has 135% of the band's thickness.
    assertTriple([atTab[0]!, atTab[1]!, width], [0.0234, 0.0234, 0.03], "half widths", 1e-4);
    assert.ok(Math.abs(crown - 0.4047) < 1e-4, `strap crown ${crown}`);
  } finally {
    fixture.close();
  }
});

test("weighs a guitar strap part of stated sizes by its leather", () =>
  assertMatterMass(AutoMovieArchetypeInstrumentAccessory.part({ kind: "guitarStrap", span: 0.5 }), 0.12));

test("hangs both ends of the guitar strap part level at any drop", () =>
  readObjects(
    {
      reference: AutoMovieArchetypeInstrumentAccessory.part({ kind: "guitarStrap" }),
      long: AutoMovieArchetypeInstrumentAccessory.part({ kind: "guitarStrap", drop: 0.6 }),
    },
    ({ site }) => {
      for (const [id, drop] of [["reference", 0.45], ["long", 0.6]] as const) {
        assertTriple(site(id, "shoulder").at, [0, drop, 0], `${id} on the shoulder`);
        assertTriple(site(id, "shoulder").out, [0, -1, 0], `${id} down to the shoulder`);
        assertTriple(site(id, "tailEnd").at, [-0.2515, 0, 0], `${id} at the tail`);
        assertTriple(site(id, "heelEnd").at, [0.2515, 0, 0], `${id} at the heel`);
      }
    },
  ));

// A loop of 26 cm, a lead of 8 cm and a hook of 18 mm, and half a cord and half a wire.
test("hangs the saxophone strap part from the nape", () =>
  assertObjectPart(AutoMovieArchetypeInstrumentAccessory.part({ kind: "saxophoneStrap" }), {
    kg: 0.06,
    size: [0.167, 0.36325, 0.0105],
    foot: -0.36325,
    tolerance: 1e-4,
  }));

test("fits a saxophone strap to a wider loop, thicker cord and open hook", () => {
  const strap = {
    kind: "saxophoneStrap", neckWidth: 0.2, neckDrop: 0.3, lead: 0.1,
    cordDiameter: 0.008, hookRadius: 0.012,
  } as const;
  const build = { hookMouth: 60, hookWire: 0.75, adjuster: { width: 4, height: 3, depth: 2 } };
  readObjects({
    fitted: AutoMovieArchetypeInstrumentAccessory.part({ ...strap, build, kg: 0.08 }),
    narrow: AutoMovieArchetypeInstrumentAccessory.part({ ...strap, build }),
    wide: AutoMovieArchetypeInstrumentAccessory.part({ ...strap, build: { ...build, hookMouth: 120 } }),
  }, ({ site, extent, weigh }) => {
    assertTriple(site("fitted", "neck").at, [0, -0.008, 0], "under the cord");
    assertTriple(site("fitted", "adjuster").at, [0, -0.304, 0], "below the loop");
    assertTriple(site("fitted", "hook").at, [0, -0.416, 0], "at the hook centre");
    const { min, max } = extent("fitted");
    assertTriple([max.x - min.x, min.y, max.z - min.z], [0.208, -0.431, 0.016], "cord, wire and adjuster", 1e-4);
    assert.ok(Math.abs(weigh("fitted").mass - 0.08) < 1e-9);
    assert.ok(weigh("narrow").mass > weigh("wide").mass, "a wider mouth leaves less wire");
  });
});

test("weighs a saxophone strap part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeInstrumentAccessory.part({ kind: "saxophoneStrap", lead: 0.08 }), 0.06));

test("lowers the hook of the saxophone strap part with its lead alone", () =>
  readObjects(
    {
      reference: AutoMovieArchetypeInstrumentAccessory.part({ kind: "saxophoneStrap" }),
      long: AutoMovieArchetypeInstrumentAccessory.part({ kind: "saxophoneStrap", lead: 0.12 }),
    },
    ({ site }) => {
      for (const [id, hook] of [["reference", -0.3525], ["long", -0.3925]] as const) {
        assertTriple(site(id, "neck").at, [0, -0.007, 0], `${id} on the nape`);
        assertTriple(site(id, "adjuster").at, [0, -0.2635, 0], `${id} under the loop`);
        assertTriple(site(id, "hook").at, [0, hook, 0], `${id} at the hook`);
      }
    },
  ));

// High detail rounds the corners, so only the thickness is the same in both.
test("lays the plectrum part flat", () =>
  assertObjectPart(AutoMovieArchetypeInstrumentAccessory.part({ kind: "plectrum" }), {
    kg: 0.0005,
    size: [undefined, 0.0008, undefined],
  }));

test("cuts the plectrum to the stated outline and sets the pinch behind the tip", () =>
  readObjects({
    pick: AutoMovieArchetypeInstrumentAccessory.part({
      kind: "plectrum", length: 0.04, thickness: 0.0012, width: 0.03, kg: 0.0009,
      build: {
        outline: [{ out: 0.05, up: 0.5 }, { out: 0.45, up: -0.2 }, { out: 0.3, up: -0.5 }],
        pick: { up: -0.1, wide: 0.4 },
      },
    }),
  }, ({ site, extent, weigh }) => {
    const { min, max } = extent("pick");
    assertTriple([max.x - min.x, max.y, max.z - min.z], [0.027, 0.0012, 0.04], "outline");
    assertTriple(site("pick", "pick").at, [0, 0.0006, -0.004], "pinch");
    assertTriple(site("pick", "pickTip").at, [0, 0.0006, 0.02], "tip");
    assert.ok(Math.abs(weigh("pick").mass - 0.0009) < 1e-9);
  }));

test("weighs a plectrum part of stated sizes by its celluloid", () =>
  assertMatterMass(AutoMovieArchetypeInstrumentAccessory.part({ kind: "plectrum", length: 0.03 }), 0.0005));

test("points the plectrum part away from the fingers that pinch it", () =>
  readObjects({ it: AutoMovieArchetypeInstrumentAccessory.part({ kind: "plectrum" }) }, ({ site, extent }) => {
    assertTriple(site("it", "pickTip").at, [0, 0.0004, 0.015], "tip");
    assertTriple(site("it", "pickTip").out, [0, 0, 1], "forward");
    assertTriple(site("it", "pick").at, [0, 0.0004, -0.0075], "fingers");
    assertTriple(site("it", "pick").out, [0, 0, -1], "behind");
    const { min, max } = extent("it");
    assertTriple([max.x + min.x, min.y, 0], [0, 0, 0], "alike on both sides, on the floor");
  }));

test.each(AutoMovieArchetypeInstrumentAccessory.CHOICES.kind)(
  "draws a distinct high-detail surface for %s while keeping low-detail physics invariant",
  (kind) => assertPartDualDetail({ [kind]: AutoMovieArchetypeInstrumentAccessory.part({ kind }) }),
);

test("declares yielding lines on guitar and saxophone straps when matter is supplied", () => {
  const matter = { stretch: 5000, bend: 0, twist: 0, damping: 0.1, source: "test strap" };
  const guitar = AutoMovieArchetypeInstrumentAccessory.part({ kind: "guitarStrap", matter });
  assert.ok(guitar.lines?.band);
  assert.deepEqual(guitar.lines.band.matter, matter);
  assert.ok(guitar.lines.band.section !== undefined);

  const sax = AutoMovieArchetypeInstrumentAccessory.part({ kind: "saxophoneStrap", matter });
  assert.ok(sax.lines?.lead);
  assert.deepEqual(sax.lines.lead.matter, matter);
  assert.ok(sax.lines.lead.radius !== undefined);
});
