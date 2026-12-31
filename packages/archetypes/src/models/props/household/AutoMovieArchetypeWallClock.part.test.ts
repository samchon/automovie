import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWallClock } from "./AutoMovieArchetypeWallClock";

test("hangs a wall clock with its back on the wall", () => {
  assertObjectPart(AutoMovieArchetypeWallClock.part(), {
    kg: 0.7,
    foot: -0.15,
    size: [undefined, 0.3, 0.04],
    tolerance: 1e-3,
    bare: ["secondHand"],
  });
  readObjects({ clock: AutoMovieArchetypeWallClock.part() }, ({ site }) =>
    assertTriple(site("clock", "wall").out, [0, 0, -1], "back"));
});

test("drives the minute and the hour hand of a clock from its second hand", () =>
  readObjects({ clock: AutoMovieArchetypeWallClock.part() }, ({ port }) => {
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

test("sets each hour mark against the inside rim of a larger dial", () => {
  const clock = AutoMovieArchetypeWallClock.part({ diameter: 0.4, rim: 0.015, markLength: 0.024, markWidth: 0.006 });
  readPartPieces(clock, (_, points) => {
    const marks = points("mark");
    for (let hour = 0; hour < 12; ++hour) {
      const angle = hour * Math.PI / 6;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      for (const radius of [0.161, 0.185])
        for (const side of [-0.003, 0.003])
          assert.ok(marks.some(([x, y]) =>
            Math.abs(x * sin + y * cos - radius) <= 1e-6 &&
            Math.abs(x * cos - y * sin - side) <= 1e-6,
          ), `hour ${hour}, radius ${radius}, side ${side}`);
    }
  });
});

test("stacks three separate hands at their stated widths, lengths and gaps", () => {
  const clock = AutoMovieArchetypeWallClock.part({
    diameter: 0.4, dialHeight: 0.02, handGap: 0.002, handThickness: 0.001,
    hourWidth: 0.009, minuteWidth: 0.006, secondWidth: 0.002,
    hourLength: 0.08, minuteLength: 0.12, secondLength: 0.15,
  });
  readPartPieces(clock, (extent) => {
    for (const [name, width, length, front] of [
      ["hourPointer", 0.009, 0.08, 0.023],
      ["minutePointer", 0.006, 0.12, 0.026],
      ["secondPointer", 0.002, 0.15, 0.029],
    ] as const) {
      const hand = extent(name);
      assertTriple([hand.x.size, hand.y.size, hand.z.high], [width, length, front], name);
    }
  });
});
