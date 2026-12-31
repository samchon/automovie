import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";

test("stands a range from its least height to its greatest", (): void => {
  for (const [params, height] of [
    [{}, 0.885],
    [{ height: 0.85 }, 0.85],
    [{ height: 0.92 }, 0.92],
  ] as const)
    readPart(AutoMovieArchetypeRange.part(params), (range) => {
      range.stands("top", [0, height, 0.275], [0, 1, 0]);
      // Each zone lies in the middle of its quarter of the hob.
      range.stands("zone1", [-0.15, height, 0.4125], [0, 1, 0]);
      range.stands("zone4", [0.15, height, 0.1375], [0, 1, 0]);
      range.stands("knob1Face", [-0.18, height - 0.05, 0.625], [0, 0, 1]);
      range.stands("oven", [0, 0.14, 0.295], [0, 1, 0]);
      range.stands("rack", [0, 0.34, 0.295], [0, 1, 0]);
      // 5 cm under the top edge of the door, which ends 3 mm under the fascia.
      range.stands("ovenGrip", [0, height - 0.153, 0.63], [0, 0, 1]);
      assert.ok(Math.abs(range.weigh().mass - 63.7) <= 1e-9);
    });
});

test("drops the oven door of a range level with its floor", (): void =>
  readPart(AutoMovieArchetypeRange.part(), (range) => {
    // The bar lies 0.632 up the leaf and 3 cm before it.
    range.shifts("ovenGrip", { ovenDoor: 90 }, [0, -0.632 - 0.03, 0.632 - 0.03]);
    range.shifts("rack", { ovenDoor: 90 }, [0, 0, 0]);
    range.refuses({ ovenDoor: 90.1 }, { ovenDoor: -0.1 });
  }));

test("turns each knob of a range alone toward the left of its cook", (): void =>
  readPart(AutoMovieArchetypeRange.part(), (range) => {
    const up = (knob: number, state: Readonly<Record<string, number>>): readonly number[] =>
      range.port(`knob${knob}Face`, state).along;
    for (const [actual, expected] of [
      [up(2, {}), [0, 1, 0]],
      [up(2, { knob2: 90 }), [-1, 0, 0]],
      [up(2, { knob2: 270 }), [1, 0, 0]],
      [up(3, { knob2: 90 }), [0, 1, 0]],
    ] as const)
      expected.forEach((value, axis) =>
        assert.ok(Math.abs(actual[axis]! - value) <= 1e-9, `${actual} is not ${expected}`),
      );
    range.refuses({ knob2: 271 }, { knob2: -1 });
    assert.deepEqual(range.sites(), [
      ...[1, 2, 3, 4].map((knob) => `knob${knob}Face`),
      "oven",
      "ovenGrip",
      "rack",
      "top",
      ...[1, 2, 3, 4].map((zone) => `zone${zone}`),
    ]);
  }));

test("refuses a range too low for its oven", (): void =>
  refusePart(AutoMovieArchetypeRange.part({ height: 0.24 }), /positive/));

test("wires custom colors and specimen sizing onto a range declaration", (): void => {
  const custom = AutoMovieArchetypeRange.part({
    colors: { body: "#112233", dark: "#445566", metal: "#778899", knob: "#aabbcc" },
  });
  const colorOf = (id: string) => {
    const part = custom.uses[id]?.part;
    return part && "element" in part ? part.element.color : undefined;
  };
  assert.equal(colorOf("body-base"), "#112233");
  assert.equal(colorOf("body-hob"), "#112233");
  assert.equal(colorOf("body-back"), "#445566");
  assert.equal(colorOf("ovenDoor-leaf"), "#445566");
  assert.equal(colorOf("body-rack"), "#778899");
  assert.equal(colorOf("ovenDoor-pull"), "#778899");
  assert.equal(colorOf("knob1-knob"), "#aabbcc");

  const published = AutoMovieArchetypeRange.part();
  const specimen = AutoMovieArchetypeRange.part({ sizes: "specimen", width: 0.45, depth: 0.5, mass: 35 });
  assert.ok(published.draw && "bands" in published.draw && published.draw.bands !== undefined);
  assert.ok(specimen.draw && (!("bands" in specimen.draw) || specimen.draw.bands === undefined));
  assert.equal(specimen.draw?.limits?.height?.required, true);
  assert.equal(specimen.draw?.limits?.width?.required, true);
  refusePart(specimen, /height/i);
});
