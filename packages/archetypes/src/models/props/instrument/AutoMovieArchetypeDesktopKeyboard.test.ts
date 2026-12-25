import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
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

/** Every block closed up to its neighbours. The places and the pitch are authored for this test. */
const CLOSE = {
  build: { pitch: 0.0185 },
  blocks: [
    ...BLOCKS.main,
    ...[...BLOCKS.functions, ...BLOCKS.system.map((block) => ({ ...block, left: 15.05 }))].map((block) => ({
      ...block, rows: block.rows.map((row) => ({ ...row, row: -3.05 })),
    })),
    ...[...BLOCKS.navigation, ...BLOCKS.arrows].map((block) => ({ ...block, left: 15.05 })),
    ...BLOCKS.keypad.map((block) => ({ ...block, left: 18.1 })),
  ],
} as const;

describe("AutoMovieArchetypeDesktopKeyboard", (): void => {
  test("bears the blocks that its author chooses, each key with a cap that presses", (): void => {
    const board = { sizes: "specimen", width: 0.45, depth: 0.14, height: 0.03, mass: 0.9, margin: 0.008 } as const;
    for (const [label, count, params] of [
      ["all blocks", FULL, { ...board, blocks: Object.values(BLOCKS).flat() }],
      ["no keypad", FULL - 17, { ...board, blocks: [
        ...BLOCKS.main, ...BLOCKS.functions, ...BLOCKS.system, ...BLOCKS.navigation, ...BLOCKS.arrows,
      ] }],
      ["the main block and the arrows", 65, { ...board, blocks: [...BLOCKS.main, ...BLOCKS.arrows] }],
      ["the main block", 61, board],
      ["a keypad alone", 17, { ...board, blocks: BLOCKS.keypad }],
      ["a Magic Keyboard with all blocks", FULL, { model: "touchId", margin: 0.0027, ...CLOSE }],
    ] satisfies [string, number, AutoMovieArchetypeDesktopKeyboard.IParams][]) {
      const { model, reader } = prepareStationery(AutoMovieArchetypeDesktopKeyboard.create(params));
      const caps = model.parts.filter(({ id }) => id.endsWith("Cap")).map(({ id }) => id);
      assert.equal(caps.length, count, label);
      assert.equal(model.affordances.filter((site) => site.kind === "slider" && site.label === "button").length, count, label);
      const [plate, keys] = [archetypeExtent(reader, "x", ["bottom"]), archetypeExtent(reader, "x", caps)];
      assert.ok(Math.abs(keys.low - plate.low - (plate.high - keys.high)) <= 1e-12, `${label} centred across`);
      assert.equal(model.affordances.some(({ id }) => id === "homeRow"), caps.includes("aCap"), label);
    }
  });

  test("opens the frame along the keys of a block, an inverted T round the arrows", (): void => {
    const board = { sizes: "specimen", width: 0.45, depth: 0.14, height: 0.03, mass: 0.9, margin: 0.008 } as const;
    for (const [label, corners, blocks] of [
      ["the arrows", 8, BLOCKS.arrows],
      ["the main block", 4, BLOCKS.main],
      ["the keypad", 4, BLOCKS.keypad],
    ] as const) {
      const base = AutoMovieArchetypeDesktopKeyboard.create({ ...board, blocks }).parts!.find(({ id }) => id === "base")!;
      assert.ok(base.shape?.type === "extrusion", label);
      assert.deepEqual(base.shape.holes!.map((hole) => hole.length), [corners], label);
    }
  });

  test("builds each Magic Keyboard whole at Apple's size and weight, whatever the seed", (): void => {
    for (const [model, mass] of MODELS)
      for (const seed of [undefined, 9]) {
        const keyboard = prepareStationery(AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model }, seed));
        for (const axis of ["x", "y", "z"] as const)
          assert.ok(Math.abs(archetypeExtent(keyboard.reader, axis).size - SIZE[axis]) <= 1e-12, `${model} ${seed} ${axis}`);
        assert.ok(Math.abs(keyboard.model.properties!.mass - mass) <= 1e-12, `${model} ${seed} mass`);
      }
  });

  test("lays the five key rows on the top behind an even margin at the front and sides, the home row centred in the third", (): void => {
    for (const [model] of MODELS) {
      const keyboard = prepareStationery(AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model }, 2));
      const x = archetypeExtent(keyboard.reader, "x");
      const y = archetypeExtent(keyboard.reader, "y");
      const z = archetypeExtent(keyboard.reader, "z");
      const keys = stationerySite(keyboard.model, "keys");
      assert.ok(Math.abs(keys.frame.translation.y - y.high) <= 1e-12, `${model} keys on the top face`);
      assert.ok(Math.abs(keys.frame.translation.x) <= 1e-12, `${model} centred across`);
      assert.ok(Math.abs((keys.depth ?? 0) - ROWS * PITCH) <= 1e-12, `${model} five rows deep`);
      const side: number = (x.size - (keys.width ?? 0)) / 2;
      const front: number = z.high - (keys.frame.translation.z + (keys.depth ?? 0) / 2);
      assert.ok(side > 0 && Math.abs(front - side) <= 1e-12, `${model} the same margin at the front and the sides`);
      const caps = keyboard.model.parts.filter(({ id }) => id.endsWith("Cap")).map(({ id }) => id);
      assert.equal(caps.length, 61, `${model} a cap for every key of the ANSI block`);
      assert.equal(keyboard.model.affordances.filter((site) => site.kind === "slider" && site.label === "button").length, caps.length, `${model} each presses`);
      assert.ok(archetypeExtent(keyboard.reader, "z", caps).high < z.high - front && archetypeExtent(keyboard.reader, "x", caps).size < 15 * PITCH, `${model} the caps inside the block`);
      const home = stationerySite(keyboard.model, "homeRow");
      assert.ok(Math.abs(home.frame.translation.z - keys.frame.translation.z) <= 1e-12, `${model} the third of five rows`);
      assert.ok(Math.abs((home.width ?? 0) - HOME_KEYS * PITCH) <= 1e-12, `${model} ten keys wide`);
      assert.ok(Math.abs((home.depth ?? 0) - PITCH) <= 1e-12, `${model} one key deep`);
    }
  });
});
