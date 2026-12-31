import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeMyriapod } from "./AutoMovieArchetypeMyriapod";

for (const segments of [12, 8])
  test(`Myriapod draws detailed plates on its ${segments} segments without changing physical parts`, () => {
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
        `tail at ${tail[2]} vs -${AutoMovieArchetypeMyriapod.REFERENCE.length}`,
      );
      assert.ok(
        Math.abs(fixture.weigh("myriapod").mass - AutoMovieArchetypeMyriapod.REFERENCE.mass) <= 1e-9,
        "mass",
      );
    } finally {
      fixture.close();
    }
  });
