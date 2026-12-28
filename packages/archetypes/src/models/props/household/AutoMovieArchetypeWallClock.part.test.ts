import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWallClock as WallClock } from "./AutoMovieArchetypeWallClock";

test("hangs a wall clock with its back on the wall", () => {
  assertObjectPart(WallClock.part(), {
    kg: 0.7,
    foot: -0.15,
    size: [undefined, 0.3, 0.04],
    tolerance: 1e-3,
    bare: ["secondHand"],
  });
  readObjects({ clock: WallClock.part() }, ({ site }) =>
    assertTriple(site("clock", "wall").out, [0, 0, -1], "back"));
});

test("drives the minute and the hour hand of a clock from its second hand", () =>
  readObjects({ clock: WallClock.part() }, ({ port }) => {
    /** Where the side of a hand points that looks to the right at twelve. */
    const right = (hand: string, seconds: number) =>
      port("clock", `joint:${hand}Hand`, { secondHand: 6 * seconds }).along;
    const clockwise = (degrees: number): [number, number, number] => [
      Math.cos((degrees * Math.PI) / 180),
      -Math.sin((degrees * Math.PI) / 180),
      0,
    ];
    // At 0:00:20, at 0:10 and at 5:00.
    assertTriple(right("second", 20), clockwise(120), "second hand after 20 s");
    assertTriple(right("minute", 20), clockwise(2), "minute hand after 20 s");
    assertTriple(right("minute", 600), clockwise(60), "minute hand after ten minutes");
    assertTriple(right("hour", 600), clockwise(5), "hour hand after ten minutes");
    assertTriple(right("minute", 18000), clockwise(0), "minute hand after five hours");
    assertTriple(right("hour", 18000), clockwise(150), "hour hand after five hours");
  }));
