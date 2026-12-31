import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeLectern } from "./AutoMovieArchetypeLectern";

const INCH = 0.0254;
const RADIAN = Math.PI / 180;

test("falls the reading surface of a lectern toward the speaker", (): void => {
  for (const [params, height, slope] of [
    [{}, 46 * INCH, 15],
    [{ height: 1.1, slope: 0, mass: 30 }, 1.1, 0],
    [{ height: 1.3, slope: 25, mass: 30 }, 1.3, 25],
  ] as const)
    readPart(AutoMovieArchetypeLectern.part(params), (lectern) => {
      const depth = 15.75 * INCH;
      const sine = Math.sin(slope * RADIAN);
      const cosine = Math.cos(slope * RADIAN);
      // The surface is 2 cm thick, and its upper rear edge stands at the height.
      lectern.stands("top", [0, height - 0.5 * depth * sine, 0.02 * sine], [0, cosine, sine]);
      lectern.stands(
        "face",
        [0, height - depth * sine, 0.5 * depth * cosine + 0.02 * sine],
        [0, cosine, sine],
      );
      assert.ok(Math.abs(lectern.port("top").along[0] - 1) <= 1e-9, "level across");
      const x = 11.5 * INCH;
      lectern.spans(
        [-x, 0, -0.5 * depth * cosine],
        [x, height, 0.5 * depth * cosine + 0.02 * sine],
      );
      assert.ok(Math.abs(lectern.weigh().mass - (slope === 15 ? 22.5 : 30)) <= 1e-9);
      assert.deepEqual(lectern.sites(), ["face", "top"]);
    });
});

test("refuses a lectern of two boards wider than itself", (): void =>
  refusePart(AutoMovieArchetypeLectern.part({ width: 0.03 }), /positive/));

for (const [name, params] of [
  ["width", { width: 0.04, panel: 0.02 }],
  ["depth", { depth: 0.05, slope: 60, panel: 0.02 }],
  ["height", { height: 0.24, depth: 0.4, slope: 30, panel: 0.02 }],
] as const)
  test(`refuses a lectern with no clear ${name} inside the sloped cabinet`, () =>
    refusePart(AutoMovieArchetypeLectern.part(params), /positive/));
