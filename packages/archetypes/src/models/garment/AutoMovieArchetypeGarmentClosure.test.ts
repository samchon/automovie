import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";
import { AutoMovieArchetypeGarmentClosure as C } from "./AutoMovieArchetypeGarmentClosure";

const pair = (y: number) => ({
  left: { panel: "tab", point: { x: 0, y } }, right: { panel: "tab", point: { x: 0.1, y } },
});
const at = (from: number) => ({ type: "run", piece: "tab", run: "left", from, to: from + 0.05 }) as const;
const tab = G.strip({ id: "tab", length: 0.3, width: 0.1, allowance: 0,
  free: { top: "rim", bottom: "rim", left: "rim", right: "rim" } });

it("carries solids and ordered slider stops with scoped fastenings", () => {
  const part = G.draft(undefined, {
    id: "test", density: 0.2, parts: [
      tab,
      C.button({ id: "snap", ...pair(0.03), at: at(0.875) }),
      C.zipper({ id: "zip", at: at(0.8), teeth: [
        { ...pair(0.09), at: at(0.675) }, { ...pair(0.15), at: at(0.475) },
      ] }),
      C.lacing({ id: "cord", pairs: [pair(0.2), pair(0.24)] }),
      C.tie({ id: "knot", ...pair(0.27) }),
      C.hardware({ site: { type: "ledge", id: "stud", at: at(0.2) },
        body: { shape: { type: "sphere", radius: 0.01 }, density: 1000 } }),
    ],
  });
  const cut = cutGarment(G.draft(undefined, { id: "tabs", density: 0.2, parts: [{ id: "outer", part }] }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const { solids, topology } = cut.value;
  assert.equal(topology!.closures!.length, 6);
  assert.ok(topology!.closures!.every(({ left, right }) => topology!.particles[left] !== topology!.particles[right]));
  assert.deepEqual(solids!.map((s) => s.site), ["outer.snap", "outer.zip", "outer.stud"]);
  assert.ok(nclose(solids![2]!.mass, Math.PI / 750, 1e-10));
  const site = topology!.sites!.find((s) => s.id === "outer.zip");
  assert.ok(site?.type === "face");
  assert.deepEqual(site.stops!.map((stop) => stop.closure), ["outer.zip.0", "outer.zip.1"]);
  assert.notDeepEqual(site.stops![0], site.stops![1]);
});

it("rejects a zipper with no teeth", () => {
  const cut = cutGarment(G.draft(undefined, {
    id: "empty", density: 0.2, parts: [tab, C.zipper({ id: "zip", at: at(0), teeth: [] })],
  }));
  assert.ok(!cut.success && cut.errors.some((error) => error.path.includes("zip.pairs")));
});
