import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { crossedFaces } from "../../../internal/test/archetypes/crossedFaces";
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

describe("AutoMovieArchetypeDesktopKeyboard", (): void => {
  test("bears the blocks that its author chooses, each key with a cap that presses", (): void => {
    const board = { sizes: "specimen", width: 0.45, depth: 0.14, height: 0.03, mass: 0.9, margin: 0.008 } as const;
    for (const [label, count, params] of [
      ["all blocks", FULL, { ...board, blocks: Object.values(BLOCKS).flat() }],
      ["a keypad alone", 17, { ...board, blocks: BLOCKS.keypad }],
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
    const board = AutoMovieArchetypeDesktopKeyboard.create({
      sizes: "specimen", width: 0.45, depth: 0.14, height: 0.03, mass: 0.9, margin: 0.008, blocks: BLOCKS.arrows,
    });
    const { reader } = prepareStationery(board);
    const middle = (axis: "x" | "z", key: string): number => {
      const { low, high } = archetypeExtent(reader, axis, [`${key}Cap`]);
      return (low + high) / 2;
    };
    const crossed = crossedFaces(board);
    const frame = (across: string, along: string): number => {
      const at = { x: middle("x", across), z: middle("z", along) };
      return crossed(["base"], { ...at, y: 0.1 }, { ...at, y: -0.1 });
    };
    assert.equal(frame("arrowUp", "arrowUp"), 0, "open under the upper key");
    for (const key of ["arrowLeft", "arrowDown", "arrowRight"]) assert.equal(frame(key, key), 0, key);
    for (const side of ["arrowLeft", "arrowRight"]) assert.ok(frame(side, "arrowUp") >= 2, `closed above ${side}`);
  });

  test("builds each Magic Keyboard whole at Apple's size and weight", (): void => {
    for (const [model, mass] of MODELS) {
      const keyboard = prepareStationery(AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model }));
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(archetypeExtent(keyboard.reader, axis).size - SIZE[axis]) <= 1e-12, `${model} ${axis}`);
      assert.ok(Math.abs(keyboard.model.properties!.mass - mass) <= 1e-12, `${model} mass`);
    }
  });

  test("lays the five key rows on the top behind an even margin at the front and sides, the home row centred in the third", (): void => {
    const { model, reader } = prepareStationery(
      AutoMovieArchetypeDesktopKeyboard.create({ ...KEYBOARD_INPUTS.keyboard, model: "touchId" }),
    );
    const x = archetypeExtent(reader, "x");
    const y = archetypeExtent(reader, "y");
    const z = archetypeExtent(reader, "z");
    const keys = stationerySite(model, "keys");
    assert.ok(Math.abs(keys.frame.translation.y - y.high) <= 1e-12, "keys on the top face");
    assert.ok(Math.abs(keys.frame.translation.x) <= 1e-12, "centred across");
    assert.ok(Math.abs(keys.depth! - ROWS * PITCH) <= 1e-12, "five rows deep");
    const side: number = (x.size - keys.width!) / 2;
    const front: number = z.high - (keys.frame.translation.z + keys.depth! / 2);
    assert.ok(side > 0 && Math.abs(front - side) <= 1e-12, "the same margin at the front and the sides");
    const caps = model.parts.filter(({ id }) => id.endsWith("Cap")).map(({ id }) => id);
    assert.equal(caps.length, 61, "a cap for every key of the ANSI block");
    assert.ok(archetypeExtent(reader, "z", caps).high < z.high - front && archetypeExtent(reader, "x", caps).size < 15 * PITCH, "the caps inside the block");
    const home = stationerySite(model, "homeRow");
    assert.ok(Math.abs(home.frame.translation.z - keys.frame.translation.z) <= 1e-12, "the third of five rows");
    assert.ok(Math.abs(home.width! - HOME_KEYS * PITCH) <= 1e-12, "ten keys wide");
    assert.ok(Math.abs(home.depth! - PITCH) <= 1e-12, "one key deep");
  });
});
