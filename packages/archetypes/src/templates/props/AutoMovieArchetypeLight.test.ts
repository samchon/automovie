import { portSites } from "../../internal/test/parts/portSites";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

test("dispatches every light kind to its public producer template", () => {
  const candle = AutoMovieArchetypeLight.part({ kind: "candle" });
  assert.equal(candle.type, "assembly");
  assert.ok(candle.uses.wax && candle.uses.wick);
  assert.ok(candle.sites?.grip && candle.sites.light);
  const torch = AutoMovieArchetypeLight.part({ kind: "fireTorch" });
  assert.equal(torch.type, "assembly");
  assert.ok(torch.sites?.grip && torch.sites.light);
  const pendant = AutoMovieArchetypeLight.part({ kind: "pendant" });
  assert.equal(pendant.type, "assembly");
  assert.ok(pendant.uses.cord && pendant.uses.shade);
  assert.ok(pendant.sites?.hook && pendant.sites.grip && pendant.sites.light);
  for (const kind of ["tableLamp", "floorLamp"] as const) {
    const lamp = AutoMovieArchetypeLight.part({ kind });
    assert.equal(lamp.type, "assembly");
    assert.ok(lamp.uses.base && lamp.uses.stem && lamp.uses.shade);
    assert.ok(lamp.sites?.grip && lamp.sites.light);
  }
  const lantern = AutoMovieArchetypeLight.part({ kind: "lantern" });
  assert.equal(lantern.type, "assembly");
  assert.ok(lantern.sites?.grip && lantern.sites.light);
});

test("a symbolic torch uses the supplied head diameter as the omitted head length", () => {
  const torch = AutoMovieArchetypeLight.part({
    kind: "fireTorch", length: 0.9, headDiameter: { dimension: "head" }, kg: 1.4,
  });
  for (const head of [0.1, 0.065, 0.1]) {
    const parent = AutoMovieArchetypePart.use(portSites(torch), {
      draw: { family: "torch", units: { head: "m" }, fixed: { head } },
    });
    readPart(parent, (part) => {
      assert.ok(Math.abs(part.weigh().mass - 1.4) < 1e-9);
      assert.ok(Math.abs(part.port("site:grip").at[1] - (0.9 - head) / 2) < 1e-9);
    });
  }
});
