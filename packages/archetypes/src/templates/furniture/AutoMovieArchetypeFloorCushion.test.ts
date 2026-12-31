import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";

test("floor cushion zabuton exposes its seat and edge grip", (): void =>
  readPart(AutoMovieArchetypeFloorCushion.part(), (cushion) => {
    cushion.spans([-0.275, 0, -0.295], [0.275, 0.08, 0.295]);
    cushion.stands("seat", [0, 0.08, 0.1475], [0, 1, 0]);
    cushion.stands("edgeGrip", [0.253, 0.04, 0], [1, 0, 0]);
    assert.deepEqual(cushion.sites(), ["edgeGrip", "seat"]);
    assert.ok(Math.abs(cushion.weigh().mass - 1) <= 1e-9);
  }));

test("floor cushion bean bag can sink its bolster independently", (): void =>
  readPart(AutoMovieArchetypeFloorCushion.part({ kind: "beanBag", sink: 0.08 }), (bag) => {
    bag.shifts("backBolster", { bolsterSink: 0.08 }, [0, -0.08, 0]);
    bag.shifts("edgeGrip", { bolsterSink: 0.08 }, [0, 0, 0]);
    assert.ok(bag.sites().includes("seat"));
    assert.ok(Math.abs(bag.weigh().mass - 6) <= 1e-9);
  }));
