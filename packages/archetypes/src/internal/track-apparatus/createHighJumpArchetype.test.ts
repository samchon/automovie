import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResult, IAutoMovieAffordance } from "@automovie/interface";

import { archetypeBandSweep } from "../test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createHighJumpArchetype } from "./createHighJumpArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

type Apparatus = Extract<ReturnType<typeof createHighJumpArchetype>, IAutoMovieResult.ISuccess<unknown>>["value"];

const WA: string = "World Athletics Technical Rules 2020";

function vault(seed: number): Apparatus {
  return requireArchetypeFixture(createHighJumpArchetype({ kind: "poleVault" }, seed));
}

function contacts(apparatus: Apparatus): string[] {
  return apparatus.affordances
    .map((contact: IAutoMovieAffordance): string => `${contact.id}:${contact.kind}`)
    .sort();
}

describe("createHighJumpArchetype", (): void => {
  test("draws the pole vault's bar, pegs and setting inside the rules", (): void => {
    type Samples = ReturnType<typeof vault>;
    assert.deepEqual(
      archetypeBandSweep.measure(
        (
          [
            ["crossbar length", 4.48, 4.52, `${WA} 26.7`, (samples: Samples): number => archetypeExtent(samples, "x", ["crossbar"]).size],
            ["crossbar height", 2, 6.3, "a setting", (samples: Samples): number => archetypeExtent(samples, "y", ["crossbar"]).high],
            [
              "peg span",
              4.28,
              4.37,
              `${WA} 28.10`,
              (samples: Samples): number => {
                const made: Apparatus = samples;
                return archetypeExtent(made, "x", ["arm-left"]).low - archetypeExtent(made, "x", ["arm-right"]).high;
              },
            ],
            ["bar beyond the zero line", 0, 0.8, `${WA} Figure (c) TR28`, (samples: Samples): number => samples.affordance("bar").frame.translation.z],
          ] satisfies [string, number, number, string, (samples: Samples) => number][]
        ).map(([name, minimum, maximum, source, measure]) => ({
          name,
          minimum,
          maximum,
          source,
          measure,
          tolerance: 1e-9,
        })),
        vault,
      ),
      [],
    );
  });

  test("sinks the box socket 0.2 m under the runway on a 0.224 m stop board", (): void => {
    const socket = vault(3).affordance("box").frame.translation;
    assert.ok(Math.abs(socket.y + 0.2) <= 1e-9);
    assert.ok(Math.abs(Math.hypot(socket.y, socket.z) - 0.224) <= 1e-3);
  });

  test("stands both standards on the runway outside the bar's ends", (): void => {
    const made: Apparatus = vault(3);
    const bar = archetypeExtent(made, "x", ["crossbar"]);
    assert.ok(archetypeExtent(made, "x", ["upright-left"]).low > bar.high);
    assert.ok(archetypeExtent(made, "x", ["upright-right"]).high < bar.low);
    for (const id of ["upright-left", "upright-right"])
      assert.ok(Math.abs(archetypeExtent(made, "y", [id]).low) <= 1e-3, id);
  });

  test("adds the box only to the pole vault and keeps the high jump above the floor", (): void => {
    assert.deepEqual(contacts(vault(3)), ["bar:bar", "box:socket"]);
    const high: Apparatus = requireArchetypeFixture(createHighJumpArchetype({}, 3));
    assert.deepEqual(contacts(high), ["bar:bar"]);
    assert.ok(archetypeExtent(high, "y").low >= -1e-9);
  });
});
