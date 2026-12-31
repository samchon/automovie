import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPartFixture } from "../../../internal/test/archetypes/IPartFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDragged } from "./AutoMovieArchetypeDragged";

test("stands every ground-drawn load on the floor with its contacts and mass", (): void => {
  const fixture: IPartFixture = openPartFixture({
    plough: AutoMovieArchetypeDragged.part({ kind: "plough" }),
    harrow: AutoMovieArchetypeDragged.part({ kind: "harrow" }),
    log: AutoMovieArchetypeDragged.part({ kind: "log" }),
    sledge: AutoMovieArchetypeDragged.part({ kind: "sledge" }),
  });
  try {
    for (const [kind, mass, expectedSites] of [
      ["plough", 60, ["coupling", "leftGrip", "rightGrip", "share"]],
      ["harrow", 50, ["coupling"]],
      ["log", 300, ["coupling"]],
      ["sledge", 80, ["coupling", "inside"]],
    ] as const) {
      const { min } = fixture.extent(kind);
      assert.ok(Math.abs(min.y) <= 1e-5, `${kind} rests at y=${min.y}`);
      assert.ok(Math.abs(fixture.weigh(kind).mass - mass) <= 1e-5, kind);
      assert.deepEqual([...fixture.sites(kind)].sort(), [...expectedSites].sort(), kind);
    }
  } finally {
    fixture.close();
  }
});

test("places a plough's grips and a sledge's bed at authored sizes and preserves low/high detail", (): void => {
  const part = AutoMovieArchetypeDragged.part({
    kind: "sledge",
    length: 2.2,
    width: 0.9,
    height: 0.35,
    bedLength: 1.9,
    mass: 95,
    drawings: {
      "body-bed": { type: "bevel", width: 0.9, height: 0.04, depth: 1.9, inset: 0.008 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (sledge) => {
      assert.ok(Math.abs(sledge.port("inside").at[1] - 0.35) <= 1e-6);
      assert.ok(Math.abs(sledge.port("coupling").at[2] - 1.1) <= 1e-6);
      assert.ok(Math.abs(sledge.weigh().mass - 95) <= 1e-5);
      result = [sledge.weigh(), sledge.port("coupling"), sledge.port("inside"), sledge.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});
