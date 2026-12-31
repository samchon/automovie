import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeMagazine } from "./AutoMovieArchetypeMagazine";

const INCH = 0.0254;
const OUNCE = 0.45359237 / 16;
const PISTOL = [0.0285, 0.12555, 0.04188] as const;
const RIFLE = [0.87 * INCH, 7.5 * INCH, 2.6 * INCH] as const;

// Strike Industries' and Magpul's sizes. The rifle's is weighed at 5 oz and at 146 g, and 17 and 30
// rounds weigh 237 and 357 g.
test.each([
  ["empty pistol", AutoMovieArchetypeMagazine.part(), 1.4 * OUNCE, PISTOL],
  ["full pistol", AutoMovieArchetypeMagazine.part({ loaded: true }), 1.4 * OUNCE + 0.237, PISTOL],
  ["empty rifle", AutoMovieArchetypeMagazine.part({ kind: "rifle" }), (5 * OUNCE + 0.146) / 2, RIFLE],
  [
    "full rifle",
    AutoMovieArchetypeMagazine.part({ kind: "rifle", loaded: true }),
    (5 * OUNCE + 0.146) / 2 + 0.357,
    RIFLE,
  ],
] as const)("stands the %s magazine at its maker's size and mass", (_, part, kg, size) => {
  assertObjectPart(part, { kg, size });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["column", "feed", "follower", "grip", "rest"]);
  assert.deepEqual(Object.keys(part.controls!), ["follower"]);
});

test("presses the follower down along the bend of the box", () =>
  readObjects(
    {
      pistol: AutoMovieArchetypeMagazine.part(),
      full: AutoMovieArchetypeMagazine.part({ loaded: true }),
      rifle: AutoMovieArchetypeMagazine.part({ kind: "rifle" }),
    },
    ({ site, weigh }) => {
      // The follower lies 3 mm under the lips, which are 1.5 mm thick.
      const seat: number = 0.12555 - 0.0015 - 0.003;
      const rear: number = -0.04188 / 2 + 0.0015;
      assertTriple(site("pistol", "column").at, [0, seat, rear], "empty");
      assertTriple(site("pistol", "column", { follower: 0.02 }).at, [0, seat - 0.02, rear], "pressed");
      assertTriple(site("pistol", "feed").at, [0, 0.12555, 0], "lips");
      assertTriple(site("full", "column").at, [0, seat - 0.0098, rear], "under the topmost round");
      // The rounds lie in the lower half of the box, so they draw the centre down into it.
      assert.ok(weigh("full").centre[1] < 0.12555 / 2);

      // The base lies 6 mm ahead of the top, and the upper half takes a quarter of that.
      assertTriple(site("rifle", "rest").at, [0, 0, 0.003], "base");
      const from = site("rifle", "follower").at;
      const to = site("rifle", "follower", { follower: 0.05 }).at;
      const slope: number = 0.0015 / (7.5 * INCH - 0.0015 - 3.75 * INCH);
      assert.ok(Math.abs((to[2] - from[2]) / (from[1] - to[1]) - slope) <= 1e-9);
    },
  ));

test("weighs a changed magazine by its matter and a stated one as stated", () =>
  readObjects(
    {
      stated: AutoMovieArchetypeMagazine.part({ length: 0.15, kg: 0.09, loaded: true, rounds: 0.3 }),
      own: AutoMovieArchetypeMagazine.part({ lipLength: 0.02 }),
      longer: AutoMovieArchetypeMagazine.part({ lipLength: 0.025 }),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 0.39) <= 1e-9);
      // Two walls 12 mm high and two lips 5.5 mm wide of 1.5 mm sheet, 5 mm longer.
      const more: number = MATTER_DENSITIES.plastic * 2 * 0.0015 * (0.012 + 0.0055) * 0.005;
      assert.ok(Math.abs(weigh("longer").mass - weigh("own").mass - more) <= 1e-9);
    },
  ));
