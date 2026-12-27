import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRadio as Radio } from "./AutoMovieArchetypeRadio";

// Motorola's sheet of the CP200d. The antenna is as long as the case is high, and the talk key
// stands out by 4 % of the thickness.
test.each([
  ["nimh1400", 0.042, 0.406],
  ["liIon1600", 0.039, 0.341],
  ["liIon2250", 0.044, 0.346],
  ["liIon2900", 0.044, 0.348],
] as const)("stands the radio %s at its maker's size and mass", (model, depth, kg) =>
  assertObjectPart(Radio.part({ model }), {
    kg,
    size: [0.0615 + 0.04 * depth, 0.2554, depth],
    tolerance: 1e-4,
  }));

test("presses the talk key of a radio and turns one of its knobs", () =>
  readObjects({ radio: Radio.part() }, ({ site }) => {
    const y: number = 0.68 * 0.1277;
    const rest = site("radio", "talkPush");
    assertTriple(rest.at, [-0.03243, y, 0], "talk key at rest");
    assertTriple(rest.out, [-1, 0, 0], "a finger pushes toward the case");
    const used = { talk: 0.00168, volume: 90 };
    assertTriple(site("radio", "talkPush", used).at, [-0.03075, y, 0], "talk key flush");
    const volume = site("radio", "volume", used);
    assertTriple(volume.at, [0.32 * 0.0615, 1.09 * 0.1277, 0], "volume knob");
    assertTriple(volume.along, [0, 0, -1], "volume knob turned");
    assertTriple(site("radio", "channel", used).along, [1, 0, 0], "channel knob stays");
  }));
