import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeWashingMachine } from "./AutoMovieArchetypeWashingMachine";

/** The axis of the drum: half of the door of 0.459 m under a panel of 0.15 m. */
const AXIS = 0.845 - 0.15 - 0.2295;

test("opens the round door of a washing machine off its fixed mouth", (): void =>
  readPart(AutoMovieArchetypeWashingMachine.part(), (washer) => {
    assert.ok(Math.abs(washer.weigh().mass - 66.3) <= 1e-9);
    assert.deepEqual(washer.sites(), [
      "dialFace",
      "doorGrip",
      "drumAperture",
      "drumEntry",
      "drumSeat",
      "loadMouth",
      "top",
    ]);
    washer.stands("top", [0, 0.845, 0.295], [0, 1, 0]);
    washer.stands("doorGrip", [0.1895, AXIS, 0.6], [0, 0, 1]);
    // The hinge is at (-0.2295, 0.59), so the bar lies 0.419 along the door and 1 cm before it.
    washer.shifts("doorGrip", { door: 90 }, [-0.419 - 0.01, 0, 0.419 - 0.01]);
    for (const [port, at] of [
      ["drumAperture", [0, AXIS, 0.54]],
      ["loadMouth", [0, AXIS, 0.54]],
      ["drumEntry", [0, AXIS, 0.51]],
      ["drumSeat", [0, AXIS - 0.2033, 0.504]],
    ] as const) {
      washer.stands(port, at);
      washer.shifts(port, { door: 160, drum: 1000 }, [0, 0, 0]);
    }
    washer.refuses({ door: 160.1 }, { door: -0.1 });
  }));

test("turns the dial of a washing machine either way", (): void =>
  readPart(AutoMovieArchetypeWashingMachine.part(), (washer) => {
    washer.stands("dialFace", [0.199, 0.77, 0.57], [0, 0, 1]);
    for (const dial of [-90, 90]) {
      const [x] = washer.port("dialFace", { dial }).along;
      assert.ok(Math.abs(x + dial / 90) <= 1e-9, `${x} at ${dial}`);
    }
    washer.refuses({ dial: 181 }, { dial: -181 });
  }));

test("honours custom sizes, mass, build values and drawing overrides on a washing machine", (): void => {
  const custom = AutoMovieArchetypeWashingMachine.part({
    width: 0.64,
    height: 0.88,
    depth: 0.62,
    door: 0.48,
    drumFlat: 0.22,
    drumDepth: 0.36,
    lipRadius: 0.16,
    mass: 74,
    build: { panel: 0.16, swing: 140 },
    drawings: {
      "body-roof": { type: "bevel", width: 0.64, height: 0.002, depth: 0.57, inset: 0.0005 },
    },
  });
  readPart(custom, (washer) => {
    assert.ok(Math.abs(washer.weigh().mass - 74) <= 1e-9);
    washer.stands("top", [0, 0.88, 0.31], [0, 1, 0]);
    const axis = 0.88 - 0.16 - 0.24;
    washer.stands("drumSeat", [0, axis - 0.22, 0.62 - 0.05 - 0.03 - 0.006], [0, 1, 0]);
    washer.refuses({ door: 140.1 });
  });
  assertPartDetail(custom, { ports: ["top", "doorGrip"], label: "washingMachine-custom" });
});

test("refuses a washing machine whose lip is wider than its front", (): void =>
  refusePart(AutoMovieArchetypeWashingMachine.part({ lipRadius: 0.3 }), /positive/));

test("wires custom colors and specimen sizing onto a washing machine declaration", (): void => {
  const custom = AutoMovieArchetypeWashingMachine.part({
    colors: { body: "#112233", dark: "#223344", metal: "#334455", ring: "#445566" },
  });
  const colorOf = (id: string) => {
    const part = custom.uses[id]?.part;
    return part && "element" in part ? part.element.color : undefined;
  };
  assert.equal(colorOf("body-left"), "#112233");
  assert.equal(colorOf("body-lip"), "#112233");
  assert.equal(colorOf("door-handle"), "#223344");
  assert.equal(colorOf("dial-mark"), "#223344");
  assert.equal(colorOf("drum-drum"), "#334455");
  assert.equal(colorOf("dial-knob"), "#334455");
  assert.equal(colorOf("door-ring"), "#445566");

  const published = AutoMovieArchetypeWashingMachine.part();
  const specimen = AutoMovieArchetypeWashingMachine.part({ sizes: "specimen", width: 0.6, depth: 0.45, door: 0.42, mass: 60 });
  assert.ok(published.draw && "bands" in published.draw && published.draw.bands !== undefined);
  assert.ok(specimen.draw && (!("bands" in specimen.draw) || specimen.draw.bands === undefined));
  assert.equal(specimen.draw?.limits?.height?.required, true);
  refusePart(specimen, /height/i);
});
