import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeDrape as Drape } from "./AutoMovieArchetypeDrape";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentClosure as C } from "./AutoMovieArchetypeGarmentClosure";

const sheet: Drape.IParams = {
  panel: G.strip({ id: "sheet", width: 0.6, length: 0.9, allowance: 0.01,
    free: { left: "side", right: "side", bottom: "hem", top: "neck" } }).pieces[0]!,
  sites: [{ type: "ledge", id: "mount", at: { type: "run", piece: "sheet", run: "top" } }],
  straps: [{ id: "strap", width: 0.04, length: 0.4, allowance: 0,
    start: { piece: "sheet", points: [{ x: 0.1, y: 0.8 }, { x: 0.14, y: 0.8 }] },
    end: { piece: "sheet", points: [{ x: 0.5, y: 0.8 }, { x: 0.46, y: 0.8 }] },
  }],
};

it("sews both ends of the shoulder strap onto an uncut sheet", () => {
  const cut = cutGarment(Drape.draft(undefined, { cut: sheet, density: 0.2 }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.equal(cut.value.topology!.overlays!.length, 2);
  assert.ok(cut.value.topology!.overlays!.every((o) => o.above.length === o.below.length && o.above.length >= 2));
  assert.ok(nclose(cut.value.outlines[0]!.grossArea, 0.54, 1e-10));
  assert.equal(cut.value.topology!.sites![0]!.type, "face");
});

it("carries a solid and reports an attachment off the sheet", () => {
  const sling = Drape.sling({ ...sheet, sites: [] });
  const mount = C.hardware({ site: sheet.sites[0]!, body: { shape: { type: "sphere", radius: 0.02 }, mass: 0.1 } });
  const cut = cutGarment(G.draft(undefined, { id: "shell", parts: [sling, mount], density: 0.3 }));
  assert.ok(cut.success && cut.value.solids![0]!.radius > 0);
  const bad = cutGarment(Drape.draft(undefined, { density: 0.2, cut: { ...sheet, straps: [
    { ...sheet.straps[0]!, start: { piece: "sheet", points: [{ x: 0, y: 1 }, { x: 0, y: 2 }] } },
  ] } }));
  assert.ok(!bad.success && bad.errors.some((e) => e.path.includes("overlays")));
});
