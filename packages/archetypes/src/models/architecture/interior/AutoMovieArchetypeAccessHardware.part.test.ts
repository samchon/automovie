import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";

test("lays a key along its blade from the middle of its bow", (): void =>
  readPart(AutoMovieArchetypeAccessHardware.part({ kind: "key" }), (key) => {
    key.spans([-0.011, 0, -0.011], [0.046, 0.0025, 0.011]);
    assert.ok(Math.abs(key.weigh().mass - 0.008) <= 1e-12);
    key.stands("bowGrip", [0.0044, 0.0025, 0], [0, 1, 0]);
    key.stands("bladeAxis", [0.0285, 0.00125, 0], [0, 1, 0]);
    key.stands("tip", [0.046, 0.00125, 0], [1, 0, 0]);
  }));

test("retains the pointed end and both sloping edges of a key blade", () => {
  const blade = [
    { along: 0, across: -0.5 }, { along: 1, across: 0.4 }, { along: 0, across: 0.5 },
  ];
  const fixture = openPartFixture({ key: AutoMovieArchetypeAccessHardware.part({ kind: "key", build: { blade } }) });
  try {
    const { centre } = fixture.weigh("key");
    assert.ok(centre[2] > 0, "the off-centre tip shifts brass toward +Z");
  } finally {
    fixture.close();
  }
});

test("offers one end of a keycard to the fingers and the other to a reader", (): void =>
  readPart(AutoMovieArchetypeAccessHardware.part({ kind: "keycard" }), (card) => {
    card.spans([-0.0428, 0, -0.02699], [0.0428, 0.00076, 0.02699]);
    assert.ok(Math.abs(card.weigh().mass - 0.005) <= 1e-12);
    card.stands("pinch", [-0.0428, 0.00038, 0], [-1, 0, 0]);
    card.stands("tapFace", [0.01712, 0.00076, 0], [0, 1, 0]);
  }));

test("presses each key of a keypad alone", (): void =>
  readPart(AutoMovieArchetypeAccessHardware.part({ kind: "accessKeypad" }), (pad) => {
    pad.spans([-0.045, -0.07, 0], [0.045, 0.07, 0.0236]);
    assert.ok(Math.abs(pad.weigh().mass - 0.25) <= 1e-9);
    pad.stands("cardZone", [0, 0.05, 0.0218], [0, 0, 1]);
    pad.stands("mountPlane", [0, 0, 0], [0, 0, -1]);
    const places = {
      keys1: [-0.025, 0.025],
      keys2: [0, 0.025],
      keys3: [0.025, 0.025],
      keys4: [-0.025, 0],
      keys5: [0, 0],
      keys6: [0.025, 0],
      keys7: [-0.025, -0.025],
      keys8: [0, -0.025],
      keys9: [0.025, -0.025],
      keys0: [0, -0.05],
      enterKey: [0.025, -0.05],
    } as const;
    for (const [key, [x, y]] of Object.entries(places)) {
      pad.stands(`${key}Face`, [x, y, 0.0236], [0, 0, 1]);
      pad.shifts(`${key}Face`, { [key]: 0.001 }, [0, 0, -0.001]);
      pad.refuses({ [key]: 0.0011 });
    }
    pad.shifts("keys1Face", { keys2: 0.001 }, [0, 0, 0]);
  }));

test("presses the button of a doorbell into its collar", (): void =>
  readPart(AutoMovieArchetypeAccessHardware.part({ kind: "doorbell" }), (bell) => {
    bell.spans([-0.03, -0.045, 0], [0.03, 0.045, 0.021]);
    assert.ok(Math.abs(bell.weigh().mass - 0.08) <= 1e-9);
    bell.stands("mountPlane", [0, 0, 0], [0, 0, -1]);
    bell.stands("buttonFace", [0, 0, 0.021], [0, 0, 1]);
    bell.shifts("buttonFace", { button: 0.0015 }, [0, 0, -0.0015]);
    bell.refuses({ button: 0.0016 }, { button: -0.0001 });
  }));

test("refuses a card of no thickness", (): void =>
  refusePart(AutoMovieArchetypeAccessHardware.part({ kind: "keycard", cardThickness: 0 }), /positive/));
