import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeDrape } from "./AutoMovieArchetypeDrape";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentClosure } from "./AutoMovieArchetypeGarmentClosure";

const sheet: AutoMovieArchetypeDrape.IParams = {
  panel: AutoMovieArchetypeGarment.strip({ id: "sheet", width: 0.6, length: 0.9, allowance: 0.01,
    free: { left: "side", right: "side", bottom: "hem", top: "neck" } }).pieces[0]!,
  sites: [{ type: "ledge", id: "mount", at: { type: "run", piece: "sheet", run: "top" } }],
  straps: [{ id: "strap", width: 0.04, length: 0.4, allowance: 0,
    start: { piece: "sheet", points: [{ x: 0.1, y: 0.8 }, { x: 0.14, y: 0.8 }] },
    end: { piece: "sheet", points: [{ x: 0.5, y: 0.8 }, { x: 0.46, y: 0.8 }] },
  }],
};

it("sews both ends of the shoulder strap onto an uncut sheet", () => {
  const cut = cutGarment(AutoMovieArchetypeDrape.draft(undefined, { cut: sheet, density: 0.2 }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.equal(cut.value.topology!.overlays!.length, 2);
  assert.ok(cut.value.topology!.overlays!.every((o) => o.above.length === o.below.length && o.above.length >= 2));
  assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.54, 1e-10));
  const topology = cut.value.topology!;
  const mount = topology.sites!.find(({ id }) => id === "mount");
  assert.ok(mount?.type === "face");
  for (const [axis, middle] of [["x", 0.3], ["y", 0.9]] as const) {
    const center = mount.particles.reduce((sum, particle, i) => {
      const draw = topology.particles.indexOf(particle);
      return sum + topology.flat[draw]![axis] * mount.weights[i]!;
    }, 0);
    assert.ok(nclose(center, middle, 1e-10));
  }
  assert.ok(nclose(topology.masses.reduce((a, b) => a + b, 0), (0.54 + 0.016) * 0.2, 1e-10));
  for (const [i, overlay] of topology.overlays!.entries()) {
    for (const [j, draw] of overlay.above.entries()) {
      assert.notEqual(topology.particles[draw], topology.particles[overlay.below[j]!]!);
      assert.equal(topology.panels[draw], "strap");
      assert.ok(nclose(topology.flat[draw]!.y, i === 0 ? 0 : 0.4, 1e-10));
    }
    const xs = overlay.below.map((draw) => {
      assert.equal(topology.panels[draw], "sheet");
      assert.ok(nclose(topology.flat[draw]!.y, 0.8, 1e-10));
      return topology.flat[draw]!.x;
    });
    assert.ok(nclose(Math.min(...xs), i === 0 ? 0.1 : 0.46, 1e-10));
    assert.ok(nclose(Math.max(...xs), i === 0 ? 0.14 : 0.5, 1e-10));
  }
});

it("carries a solid and reports an attachment off the sheet", () => {
  const sling = AutoMovieArchetypeDrape.sling({ ...sheet, sites: [] });
  const mount = AutoMovieArchetypeGarmentClosure.hardware({ site: sheet.sites[0]!, body: { shape: { type: "sphere", radius: 0.02 }, mass: 0.1 } });
  const cut = cutGarment(AutoMovieArchetypeGarment.draft(undefined, { id: "shell", parts: [sling, mount], density: 0.3 }));
  assert.ok(cut.success && cut.value.solids![0]!.radius > 0);
  assert.equal(cut.value.solids![0]!.site, "mount");
  assert.equal(cut.value.solids![0]!.mass, 0.1);
  const bad = cutGarment(AutoMovieArchetypeDrape.draft(undefined, { density: 0.2, cut: { ...sheet, straps: [
    { ...sheet.straps[0]!, start: { piece: "sheet", points: [{ x: 0, y: 1 }, { x: 0, y: 2 }] } },
  ] } }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("overlays")));
});
