import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";

test("ox publishes poll, horns and hind targets and omits horns when polled", () => {
  readPart(AutoMovieArchetypeOx.part(), (ox) => {
    assert.ok(Math.abs(ox.weigh().mass - 300) <= 1e-6);
    for (const id of ["poll", "horns", "hind"]) assert.ok(ox.sites().includes(id), id);
    ox.port("horns", { head: 5 });
  });
  readPart(AutoMovieArchetypeOx.part({ horns: false }), (polled) => {
    assert.ok(!polled.sites().includes("horns"));
  });
});

test("ox accepts authored massKg including nonpositive fault input", () => {
  const custom = AutoMovieArchetypeOx.part({ rig: AutoMovieArchetypeOx.REFERENCE.rig, massKg: 450 });
  assert.ok(JSON.stringify(custom).includes("450"));
  const faulty = AutoMovieArchetypeOx.part({ rig: AutoMovieArchetypeOx.REFERENCE.rig, massKg: 0 });
  assert.ok(JSON.stringify(faulty).includes('"totalKg":0'));
});
