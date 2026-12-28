import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeVendingMachine as VendingMachine } from "./AutoMovieArchetypeVendingMachine";

const FRONT = 0.4065;

test("stands either listed vending machine about the origin with its controls on the +X side", (): void => {
  for (const [params, width] of [
    [{}, 0.895],
    [{ model: "Merchant 6" }, 1.18],
  ] as const)
    readPart(VendingMachine.part(params), (machine) => {
      const x = 0.5 * width;
      machine.spans([-x, 0, -FRONT], [x, 1.83, FRONT]);
      assert.ok(Math.abs(machine.weigh().mass - 300) <= 1e-6);
      machine.stands("front", [0, 0.915, FRONT], [0, 0, 1]);
      machine.stands("side", [x, 0.915, 0], [1, 0, 0]);
      // The column of controls is 0.25 m wide.
      machine.stands("face", [x - 0.125, 1.45, FRONT - 0.005], [0, 0, 1]);
      for (const [slot, y] of [
        ["noteSlot", 1.35],
        ["cardReader", 1.05],
        ["coinSlot", 0.97],
      ] as const)
        machine.stands(slot, [x - 0.125, y, FRONT], [0, 0, 1]);
      // From a wall of 3 cm to the controls.
      machine.stands("bin", [-0.11, 0.25, FRONT - 0.175], [0, 1, 0]);
      machine.stands("tray1", [-0.11, 0.62, 0.5 * (0.03 - 0.17)], [0, 1, 0]);
      machine.stands("tray6", [-0.11, 0.62 + (5 / 6) * 1.2, 0.5 * (0.03 - 0.17)], [0, 1, 0]);
    });
});

test("swings the flap of a vending machine into its bin", (): void =>
  readPart(VendingMachine.part(), (machine) => {
    // The flap hangs by its upper inner edge at 0.45 m and is 0.197 m tall and 1 cm thick.
    machine.stands("flapFace", [-0.095, 0.3515, FRONT], [0, 0, 1]);
    const [sine, cosine] = [Math.sin((70 * Math.PI) / 180), Math.cos((70 * Math.PI) / 180)];
    machine.shifts("flapFace", { flap: 70 }, [
      0,
      0.0985 - 0.0985 * cosine - 0.01 * sine,
      0.01 * cosine - 0.0985 * sine - 0.01,
    ]);
    machine.refuses({ flap: 70.1 }, { flap: -0.1 });
  }));

test("presses each key of a vending machine flush with its front", (): void =>
  readPart(VendingMachine.part(), (machine) => {
    machine.stands("key1Face", [0.2925, 1.245, FRONT], [0, 0, 1]);
    machine.shifts("key1Face", { key1: 0.002 }, [0, 0, -0.002]);
    machine.shifts("key2Face", { key1: 0.002 }, [0, 0, 0]);
    machine.refuses({ key1: 0.0021 });
  }));

test("empties the trays of a vending machine without goods", (): void =>
  readPart(
    VendingMachine.part({
      build: { goods: { columns: 0, width: 0.06, height: 0.14, depth: 0.04 } },
    }),
    (machine) => machine.stands("tray1", [-0.11, 0.62, -0.07]),
  ));

test("refuses a vending machine narrower than its controls", (): void =>
  refusePart(VendingMachine.part({ width: 0.3 }), /positive/));
