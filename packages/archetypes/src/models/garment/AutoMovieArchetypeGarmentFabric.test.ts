import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentFabric } from "./AutoMovieArchetypeGarmentFabric";

it("keeps the measured yarn and bend properties on one ply without changing its source preset", () => {
  const fields = {
    id: "trial", density: 0.19, thickness: 0.0008, friction: 0.32, damping: 0.01,
    warp: 1050, weft: 670, shear: 170, bending: 0.000025,
  };
  const original = { ...AutoMovieArchetypeGarmentFabric.PRESETS.interlock };
  const fabric = AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock", ...fields });
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
    id: "sample", density: 0.9, parts: [AutoMovieArchetypeGarment.strip({
      id: "trial", length: 0.2, width: 0.1, allowance: 0, fabric,
      free: { top: "rim", bottom: "rim", left: "rim", right: "rim" },
    })],
  }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.pattern.panels[0]!.fabric, fields);
  assert.ok(nclose(cut.value.topology!.masses.reduce((a, b) => a + b, 0), 0.0038, 1e-12));
  assert.deepEqual(AutoMovieArchetypeGarmentFabric.declare({ preset: "interlock" }), original);
});

it("weighs a 100 by 200 mm swatch by its own material and plies", () => {
  for (const [preset, grams] of [["ribKnit", 5.52], ["interlock", 3.74], ["blackDenim", 6.48],
    ["swimKnit", 4.08], ["ponteRoma", 5.68], ["lightweightPolyester", 2.26]] as const) {
    const fabric = AutoMovieArchetypeGarmentFabric.declare({
      preset, thickness: 0.002, damping: 0,
      ...(preset === "interlock" ? { friction: 0 } : {}),
    });
    const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, {
      id: "sample", density: 0.9, parts: [AutoMovieArchetypeGarment.strip({ id: "cloth", length: 0.2, width: 0.1, allowance: 0,
        free: { top: "rim", bottom: "rim", left: "rim", right: "rim" }, fabric, plies: 2 })],
    }));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
    const mass: number = cut.value.topology!.masses.reduce((a, b) => a + b, 0);
    assert.ok(nclose(mass * 1000, grams * 2, 1e-9));
    assert.ok(nclose(cut.value.pattern.panels[0]!.fabric!.thickness, 0.002, 1e-12));
    assert.equal(cut.value.pattern.panels[0]!.fabric!.damping, 0);
    assert.equal(cut.value.pattern.panels[0]!.fabric!.friction, preset === "interlock" ? 0 : 0.5);
  }
});
