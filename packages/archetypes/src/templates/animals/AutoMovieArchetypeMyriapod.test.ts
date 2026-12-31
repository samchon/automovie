import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeMyriapod } from "./AutoMovieArchetypeMyriapod";

function checkMyriapod(segments: 8 | 12, label: string): void {
  const myriapod = AutoMovieArchetypeMyriapod.part({
    length: AutoMovieArchetypeMyriapod.REFERENCE.length,
    massKg: AutoMovieArchetypeMyriapod.REFERENCE.mass,
    segments,
    bend: 60,
  });
  assertPartDualDetail({ myriapod });
  assertPartDetail(myriapod, {
    ports: ["tail"],
    state: { segment2: -60, segment3: 60 },
    label: `Myriapod(${segments})`,
  });
  const fixture = openPartFixture({ myriapod });
  try {
    const tail = fixture.port("myriapod", "tail").at;
    assert.ok(
      Math.abs(tail[2] + AutoMovieArchetypeMyriapod.REFERENCE.length) <= 1e-9,
      `${label}: tail at ${tail[2]} vs -${AutoMovieArchetypeMyriapod.REFERENCE.length}`,
    );
    assert.ok(
      Math.abs(fixture.weigh("myriapod").mass - AutoMovieArchetypeMyriapod.REFERENCE.mass) <= 1e-9,
      `${label}: mass`,
    );
  } finally {
    fixture.close();
  }
}

test("Myriapod draws detailed plates on its 12 segments without changing physical parts", () => {
  checkMyriapod(12, "12 segments");
});

test("Myriapod draws detailed plates on its 8 segments without changing physical parts", () => {
  checkMyriapod(8, "8 segments");
});

test("Myriapod build path preserves body1..bodyN, leg bone ids, segment hinges and zero-mass limit", () => {
  const built = AutoMovieArchetypeMyriapod.part({
    length: AutoMovieArchetypeMyriapod.REFERENCE.length,
    massKg: 0,
    build: { segments: 22 },
  });
  assert.equal(built.totalKg, 0);
  assert.ok(built.uses.body1 !== undefined);
  assert.ok(built.uses.body22 !== undefined);
  assert.ok(built.uses.leftLeg21Bone2 !== undefined);
  assert.ok(built.joins.segment22 !== undefined);
  assert.equal(built.draw?.limits?.mass?.source, "The animal weighs something.");
});
