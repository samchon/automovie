import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";

/**
 * Apple's Magic Keyboards (support.apple.com 112037 and 121953): 41.87 cm wide,
 * 11.49 cm deep and 1.09 cm high, 0.39 kg, and 0.369 kg with Touch ID.
 */
const MODELS = [
  ["numericKeypad", 0.39],
  ["touchId", 0.369],
] satisfies [AutoMovieArchetypeDesktopKeyboard.Model, number][];
const SIZE = { x: 0.4187, y: 0.0109, z: 0.1149 } as const;

/** Full-size keys on 0.750 in (19.05 mm) centres (Deskthority wiki, Key pitch). */
const PITCH: number = 0.01905;

/** The US layout's rows from the space bar to the digits, and the home row's ten keys from A to the semicolon. */
const ROWS: number = 5;
const HOME_KEYS: number = 10;

/** The keys of a full-size ANSI keyboard. */
const FULL: number = 104;

const { BLOCKS } = AutoMovieArchetypeDesktopKeyboard;

describe("AutoMovieArchetypeDesktopKeyboard", (): void => {
  test("bears the blocks that its author chooses, each key with a cap that presses", (): void => {
    const board = { width: 0.45, depth: 0.14, height: 0.03, kg: 0.9, margin: 0.008 } as const;
    for (const [label, count, blocks, hasHome] of [
      ["all blocks", FULL, Object.values(BLOCKS).flat(), true],
      ["a keypad alone", 17, BLOCKS.keypad, false],
    ] as const) {
      const part = AutoMovieArchetypeDesktopKeyboard.part({ ...board, blocks });
      const presses = Object.keys(part.controls ?? {}).filter((id) => id.endsWith("Press"));
      assert.equal(presses.length, count, label);
      readObjects({ kb: part }, ({ sites }) => {
        assert.equal(sites("kb").includes("homeRow"), hasHome, label);
      });
    }
  });

  test("arranges the arrow block in an inverted T with open space above left and right", (): void => {
    const board = AutoMovieArchetypeDesktopKeyboard.part({
      width: 0.45,
      depth: 0.14,
      height: 0.03,
      kg: 0.9,
      margin: 0.008,
      blocks: BLOCKS.arrows,
    });
    readObjects({ kb: board }, ({ site }) => {
      const up = site("kb", "arrowUp").at;
      const down = site("kb", "arrowDown").at;
      const left = site("kb", "arrowLeft").at;
      const right = site("kb", "arrowRight").at;
      assert.ok(Math.abs(up[0] - down[0]) <= 1e-9, "up over down");
      assert.ok(Math.abs(down[2] - up[2] - PITCH) <= 1e-9, "up one row behind down");
      assert.ok(Math.abs(left[2] - down[2]) <= 1e-9 && Math.abs(right[2] - down[2]) <= 1e-9);
      assert.ok(Math.abs(down[0] - left[0] - PITCH) <= 1e-9, "left beside down");
      assert.ok(Math.abs(right[0] - down[0] - PITCH) <= 1e-9, "right beside down");
    });
    assertPartDualDetail({ arrows: board });
  });

  test("builds each Magic Keyboard whole at Apple's size and weight", (): void => {
    for (const [model, mass] of MODELS) {
      readObjects(
        {
          kb: AutoMovieArchetypeDesktopKeyboard.part({
            model,
            margin: KEYBOARD_INPUTS.keyboard.margin,
          }),
        },
        ({ extent, weigh }) => {
          const bounds = extent("kb");
          assert.ok(Math.abs(bounds.max.x - bounds.min.x - SIZE.x) <= 1e-9, `${model} x`);
          assert.ok(Math.abs(bounds.max.y - bounds.min.y - SIZE.y) <= 1e-9, `${model} y`);
          assert.ok(Math.abs(bounds.max.z - bounds.min.z - SIZE.z) <= 1e-9, `${model} z`);
          assert.ok(Math.abs(weigh("kb").mass - mass) <= 1e-9, `${model} mass`);
        },
      );
    }
  });

  test("lays the five key rows on the top behind an even margin at the front and sides, the home row centred in the third", (): void => {
    const part = AutoMovieArchetypeDesktopKeyboard.part({
      model: "touchId",
      margin: KEYBOARD_INPUTS.keyboard.margin,
    });
    const presses = Object.keys(part.controls ?? {}).filter((id) => id.endsWith("Press"));
    assert.equal(presses.length, 61, "a press for every key of the ANSI block");
    readObjects({ kb: part }, ({ compiler, extent }) => {
      const bounds = extent("kb");
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "kb" },
          { type: "affordances" },
        ),
      );
      const keys = affordances.find((entry) => entry.id === "keys")!;
      assert.ok(keys.surface?.type === "patch", "keys patch");
      const keysXs = keys.surface.outline.map((p) => p.x);
      const keysZs = keys.surface.outline.map((p) => p.z);
      const keysWidth = Math.max(...keysXs) - Math.min(...keysXs);
      const keysDepth = Math.max(...keysZs) - Math.min(...keysZs);
      assert.ok(Math.abs(keys.frame.translation.y - bounds.max.y) <= 1e-9, "keys on the top face");
      assert.ok(Math.abs(keys.frame.translation.x) <= 1e-9, "centred across");
      assert.ok(Math.abs(keysDepth - ROWS * PITCH) <= 1e-9, "five rows deep");
      const side: number = (bounds.max.x - bounds.min.x - keysWidth) / 2;
      const front: number = bounds.max.z - (keys.frame.translation.z + keysDepth / 2);
      assert.ok(side > 0 && Math.abs(front - side) <= 1e-9, "same margin at front and sides");

      const home = affordances.find((entry) => entry.id === "homeRow")!;
      assert.ok(home.surface?.type === "patch", "homeRow patch");
      const homeXs = home.surface.outline.map((p) => p.x);
      const homeZs = home.surface.outline.map((p) => p.z);
      assert.ok(
        Math.abs(home.frame.translation.z - keys.frame.translation.z) <= 1e-9,
        "the third of five rows",
      );
      assert.ok(Math.abs(Math.max(...homeXs) - Math.min(...homeXs) - HOME_KEYS * PITCH) <= 1e-9);
      assert.ok(Math.abs(Math.max(...homeZs) - Math.min(...homeZs) - PITCH) <= 1e-9);
    });
  });
});
