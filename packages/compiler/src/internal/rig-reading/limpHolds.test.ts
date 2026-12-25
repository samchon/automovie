import type { IAutoMovieModelYieldCord, IAutoMovieModelYieldSheet } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { modelSource } from "../test/modelSource";
import { limpHolds } from "./limpHolds";

const cord = (...held: readonly string[]): IAutoMovieModelYieldCord => ({
  type: "cord", held, matter: { stretch: 8000, bend: 1e-4, twist: 1e-4, damping: 0.1, source: "test" },
});
const sheet = (...held: readonly string[]): IAutoMovieModelYieldSheet => ({
  type: "sheet", along: "x", held, source: "test", fabric: { bending: 0.005 },
});
const contact = (id: string, part: string) => ({
  id, part, point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
});
const contacts = [contact("hook", "frame"), contact("hem", "cloth"), contact("knot", "rope")];

describe("The holds of a limp part", (): void => {
  test("are named where they lie on another limp part, and nowhere else", (): void => {
    const named = (yields: Parameters<typeof modelSource>[0]["yields"], limp: readonly string[]): readonly unknown[] =>
      limpHolds(modelSource({ contacts, yields }), new Set(limp)).map(({ value }) => value);
    const both = ["cloth", "rope"];
    // The rope is fast to the frame at one end and to the cloth at the other.
    const found = limpHolds(modelSource({ contacts, yields: { cloth: sheet("hem"), rope: cord("hook", "hem") } }), new Set(both));
    assert.deepEqual(found.map(({ value, severity }) => [value, severity]), [["rope", "warning"]]);
    assert.ok(found[0]!.reason.includes("hem") && !found[0]!.reason.includes("hook"));
    assert.deepEqual(named({ cloth: sheet("knot"), rope: cord("knot") }, both), ["cloth"]);
    // A cloth that stays rigid holds the rope.
    assert.deepEqual(named({ cloth: sheet("hem"), rope: cord("hook", "hem") }, ["rope"]), []);
    // A place on what a part carries is a place of its own.
    assert.deepEqual(named({ rope: { ...cord("hem"), carries: ["cloth"] } }, both), []);
  });
});
