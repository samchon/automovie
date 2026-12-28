import { test } from "vitest";

import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeInstrumentAccessory as Accessory } from "./AutoMovieArchetypeInstrumentAccessory";

// A band of 3 mm round a clear span of half a metre.
test("arches the guitar strap part over its span", () =>
  assertObjectPart(Accessory.part({ kind: "guitarStrap" }), {
    kg: 0.12,
    size: [0.506, 0.453, 0.05],
    tolerance: 1e-4,
  }));

test("weighs a guitar strap part of stated sizes by its leather", () =>
  assertMatterMass(Accessory.part({ kind: "guitarStrap", span: 0.5 }), 0.12));

test("hangs both ends of the guitar strap part level at any drop", () =>
  readObjects(
    {
      reference: Accessory.part({ kind: "guitarStrap" }),
      long: Accessory.part({ kind: "guitarStrap", drop: 0.6 }),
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
  assertObjectPart(Accessory.part({ kind: "saxophoneStrap" }), {
    kg: 0.06,
    size: [0.167, 0.36325, 0.0105],
    foot: -0.36325,
    tolerance: 1e-4,
  }));

test("weighs a saxophone strap part of stated sizes by its matter", () =>
  assertMatterMass(Accessory.part({ kind: "saxophoneStrap", lead: 0.08 }), 0.06));

test("lowers the hook of the saxophone strap part with its lead alone", () =>
  readObjects(
    {
      reference: Accessory.part({ kind: "saxophoneStrap" }),
      long: Accessory.part({ kind: "saxophoneStrap", lead: 0.12 }),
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
  assertObjectPart(Accessory.part({ kind: "plectrum" }), {
    kg: 0.0005,
    size: [undefined, 0.0008, undefined],
  }));

test("weighs a plectrum part of stated sizes by its celluloid", () =>
  assertMatterMass(Accessory.part({ kind: "plectrum", length: 0.03 }), 0.0005));

test("points the plectrum part away from the fingers that pinch it", () =>
  readObjects({ it: Accessory.part({ kind: "plectrum" }) }, ({ site, extent }) => {
    assertTriple(site("it", "pickTip").at, [0, 0.0004, 0.015], "tip");
    assertTriple(site("it", "pickTip").out, [0, 0, 1], "forward");
    assertTriple(site("it", "pick").at, [0, 0.0004, -0.0075], "fingers");
    assertTriple(site("it", "pick").out, [0, 0, -1], "behind");
    const { min, max } = extent("it");
    assertTriple([max.x + min.x, min.y, 0], [0, 0, 0], "alike on both sides, on the floor");
  }));

test.each(Accessory.CHOICES.kind)(
  "draws a distinct high-detail surface for %s while keeping low-detail physics invariant",
  (kind) => assertPartDualDetail({ [kind]: Accessory.part({ kind }) }),
);
