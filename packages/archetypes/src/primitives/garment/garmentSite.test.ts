import assert from "node:assert/strict";
import { it } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { rectanglePiece } from "../../internal/test/garment/rectanglePiece";
import { AutoMovieArchetypeGarmentDraft } from "./AutoMovieArchetypeGarmentDraft";
import { AutoMovieArchetypeGarmentSite } from "./AutoMovieArchetypeGarmentSite";

it("cuts ledges, surfaces, sockets, holds and passages from their authored places", () => {
  const garment = AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "sites",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("front")],
      sites: [
        AutoMovieArchetypeGarmentSite.ledge({
          id: "edge",
          at: { type: "run", piece: "front", run: "bottom", from: 0.25, to: 0.75 },
        }),
        AutoMovieArchetypeGarmentSite.surface({
          id: "palm",
          at: {
            type: "line",
            piece: "front",
            points: [{ x: 0.05, y: 0.05 }, { x: 0.15, y: 0.05 }, { x: 0.15, y: 0.15 }],
          },
        }),
        AutoMovieArchetypeGarmentSite.socket({
          id: "mouth",
          depth: 0.1,
          at: { type: "opening", opening: "hem" },
        }),
      ],
      passages: [AutoMovieArchetypeGarmentSite.passage({ opening: "hem", girth: 0.15 })],
      holds: [AutoMovieArchetypeGarmentSite.hold({ opening: "waist" })],
    }],
  });
  assert.deepEqual(garment.holds, [{ opening: "waist" }]);
  assert.equal(garment.passages![0]!.girth, 0.15);
  assert.deepEqual(garment.sites!.map(({ id, type }) => [id, type]), [
    ["edge", "ledge"],
    ["palm", "surface"],
    ["mouth", "socket"],
  ]);
  const cut = cutGarment(garment);
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.sites.map(({ id, type, side, depth }) => [id, type, side, depth]),
    [
      ["edge", "ledge", "outer", null],
      ["palm", "surface", "outer", null],
      ["mouth", "socket", "outer", 0.1],
    ],
  );
  assert.deepEqual(cut.value.holds, [{ opening: "waist" }]);
  assert.deepEqual(cut.value.topology!.sites!.map(({ id, type }) => [id, type]), [
    ["edge", "face"],
    ["palm", "face"],
    ["mouth", "mouth"],
  ]);
});

it("passes missing opening and closure references and invalid hold bounds to the compiler in order", () => {
  const cut = cutGarment(AutoMovieArchetypeGarmentDraft.draft(undefined, {
    id: "faulty",
    density: 0.2,
    parts: [{
      pieces: [rectanglePiece("front")],
      holds: [
        AutoMovieArchetypeGarmentSite.hold({ opening: "none" }),
        AutoMovieArchetypeGarmentSite.hold({ opening: "waist", depth: -1 }),
      ],
      sites: [
        AutoMovieArchetypeGarmentSite.socket({
          id: "badMouth",
          depth: 0.2,
          at: { type: "opening", opening: "none" },
        }),
        AutoMovieArchetypeGarmentSite.ledge({
          id: "stop",
          at: { type: "run", piece: "front", run: "bottom" },
          stops: [{ closure: "missing", at: { type: "run", piece: "front", run: "top" } }],
        }),
      ],
      passages: [AutoMovieArchetypeGarmentSite.passage({ opening: "none", girth: 0.2 })],
    }],
  }));
  assert.ok(!cut.success);
  assert.deepEqual(
    cut.errors.map(({ kind, segments, value }) => [kind, segments, value]),
    [
      ["reference", ["holds", 0], "none"],
      ["range", ["holds", 1, "depth"], -1],
      ["undecided", ["passages", 0, "opening"], "none"],
      ["range", ["sites", 0], {
        type: "socket",
        id: "badMouth",
        depth: 0.2,
        at: { type: "opening", opening: "none" },
      }],
      ["reference", ["sites", 1, "stops", 0, "closure"], "missing"],
    ],
  );
  assert.deepEqual(cut.value!.holds, [{ opening: "waist" }]);
  assert.deepEqual(cut.value!.sites.map(({ id, stops }) => [id, stops]), [["stop", undefined]]);
  assert.deepEqual(cut.value!.topology!.sites!.map(({ id }) => id), ["stop"]);
});
