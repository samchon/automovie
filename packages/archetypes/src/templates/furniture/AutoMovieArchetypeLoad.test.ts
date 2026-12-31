import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";

const SITES = ["leftGrip", "rightGrip", "top"];

test("takes a crate by the lip over the hole of either end", (): void =>
  readPart(AutoMovieArchetypeLoad.part(), (crate) => {
    crate.spans([-0.3, 0, -0.2], [0.3, 0.28, 0.2]);
    assert.ok(Math.abs(crate.weigh().mass - 2.5) <= 1e-9);
    assert.deepEqual(crate.sites(), SITES);
    crate.stands("top", [0, 0.28, 0], [0, 1, 0]);
    crate.stands("leftGrip", [0.294, 0.25, 0], [1, 0, 0]);
    crate.stands("rightGrip", [-0.294, 0.25, 0], [-1, 0, 0]);
  }));

test("weighs what lies in a crate beside the crate", (): void => {
  const height = (load: number): number => {
    let centre = NaN;
    readPart(AutoMovieArchetypeLoad.part({ load }), (crate) => {
      const weight = crate.weigh();
      assert.ok(Math.abs(weight.mass - 2.5 - load) <= 1e-9);
      centre = weight.centre[1];
    });
    return centre;
  };
  const empty: number = height(0);
  const full: number = (2.5 * empty + 10 * 0.1135) / 12.5;
  assert.ok(Math.abs(height(10) - full) <= 1e-9);
});

test("takes a filled sack by its two ends", (): void =>
  readPart(AutoMovieArchetypeLoad.part({ kind: "sack" }), (sack) => {
    sack.spans([-0.2065, 0, -0.205], [0.2065, 0.15, 0.205]);
    assert.ok(Math.abs(sack.weigh().mass - 25) <= 1e-9);
    assert.deepEqual(sack.sites(), SITES);
    sack.stands("leftGrip", [0.2065, 0.075, 0], [1, 0, 0]);
    sack.stands("rightGrip", [-0.2065, 0.075, 0], [-1, 0, 0]);
    sack.stands("top", [0, 0.15, 0], [0, 1, 0]);
  }));

test("refuses a crate too low for its holes and a sack too thin for its edges", (): void => {
  refusePart(AutoMovieArchetypeLoad.part({ height: 0.06 }), /positive/);
  refusePart(AutoMovieArchetypeLoad.part({ kind: "sack", edge: 0.08 }), /positive/);
});

test("the crate rejects negative contents and a filled sack rejects a second load", () => {
  refusePart(AutoMovieArchetypeLoad.part({ kind: "crate", load: -1 }), /Crate contents mass must not be negative/);
  refusePart(AutoMovieArchetypeLoad.part({ kind: "sack", load: 1 }), /A filled sack carries its contents in mass/);
});

test("places the load constraint directly on assembly draw without a drawn wrapper", () => {
  const crate = AutoMovieArchetypeLoad.part({ kind: "crate", load: 0 });
  assert.notEqual(crate.base, "drawn");
  assert.ok(!("drawn" in crate.uses));
  assert.equal(crate.draw?.family, "load");
  assert.equal(crate.draw?.constraints?.length, 1);
  const sack = AutoMovieArchetypeLoad.part({ kind: "sack", load: 0 });
  assert.notEqual(sack.base, "drawn");
  assert.ok(!("drawn" in sack.uses));
  assert.equal(sack.draw?.constraints?.length, 1);
});

test("exposes sackSag bend channel and applies colour on sack and crate", () => {
  const crate = AutoMovieArchetypeLoad.part({ kind: "crate", color: "#885522" });
  const crateWall = crate.uses["body-back"]!.part;
  assert.ok(crateWall.type === "leaf" && crateWall.element.color === "#885522");

  const sack = AutoMovieArchetypeLoad.part({ kind: "sack", sag: 0.04, color: "#ccbb99" });
  assert.ok("sackSag" in (sack.controls ?? {}));
  assert.equal(sack.bends?.length, 1);
  assert.equal(sack.rig?.channels?.[0]?.id, "sackSag");
  assert.equal(sack.rig?.channels?.[0]?.range?.most, 0.04);
  const belly = sack.uses["body-belly"]!.part;
  assert.ok(belly.type === "leaf" && belly.element.color === "#ccbb99");
});
