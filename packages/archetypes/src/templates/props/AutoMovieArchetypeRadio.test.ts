import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";

// Motorola's sheet of the CP200d. The antenna is as long as the case is high, and the talk key
// stands out by 4 % of the thickness.
test.each([
  ["nimh1400", 0.042, 0.406],
  ["liIon1600", 0.039, 0.341],
  ["liIon2250", 0.044, 0.346],
  ["liIon2900", 0.044, 0.348],
] as const)("stands the radio %s at its maker's size and mass", (model, depth, kg) =>
  assertObjectPart(AutoMovieArchetypeRadio.part({ model }), {
    kg,
    size: [0.0615 + 0.04 * depth, 0.2554, depth],
    tolerance: 1e-4,
  }));

test("presses the talk key of a radio and turns one of its knobs", () =>
  readObjects({ radio: AutoMovieArchetypeRadio.part() }, ({ site }) => {
    const y: number = 0.68 * 0.1277;
    const rest = site("radio", "talkPush");
    assertTriple(rest.at, [-0.03243, y, 0], "talk key at rest");
    assertTriple(rest.out, [-1, 0, 0], "a finger pushes toward the case");
    const used = { talk: 0.00168, volume: 90 };
    assertTriple(site("radio", "talkPush", used).at, [-0.03075, y, 0], "talk key flush");
    const volume = site("radio", "volumeGrip", used);
    assertTriple(volume.at, [0.32 * 0.0615, 1.09 * 0.1277, 0], "volume knob");
    assertTriple(volume.along, [0, 0, -1], "volume knob turned");
    assertTriple(site("radio", "channelGrip", used).along, [1, 0, 0], "channel knob stays");
  }));

test("centres three radio slots about the stated grille height and rejects a fractional row", () => {
  const grille = { slots: 3, y: 0.5, pitch: 0.06, width: 0.5, slot: 0.02 };
  const radio = AutoMovieArchetypeRadio.part({ width: 0.06, height: 0.15, build: { grille } });
  readPartPieces(radio, (_, points) => {
    for (const [id, y] of [["slot1", 0.066], ["slot2", 0.075], ["slot3", 0.084]] as const) {
      const vertices = points(id);
      const ys = vertices.map((point) => point[1]);
      const xs = vertices.map((point) => point[0]);
      assertTriple([Math.min(...ys), Math.max(...ys), Math.max(...xs)], [y - 0.0015, y + 0.0015, 0.015], id);
    }
  });
  const build = { grille: { ...grille, slots: 2.5 } };
  const invalid = AutoMovieArchetypeRadio.part({ build });
  const errors: unknown[] = [];
  const inner = invalid.uses.drawn?.part.type === "assembly" ? invalid.uses.drawn.part : invalid;
  const expanded = AutoMovieGeometryModel.expandPartGroups(inner, ({ kind, segments, value }) =>
    errors.push([kind, segments.at(-1), value]));
  assert.deepEqual(errors, [["range", "slots", 2.5]]);
  assert.deepEqual(Object.keys(expanded.uses).filter((name) => name.startsWith("slot")), []);
  refusePart(invalid, /slots/);
});

test("enforces required positive specimen dimensions on radio", () => {
  const radio = AutoMovieArchetypeRadio.part({
    sizes: "specimen",
    width: 0.055,
    height: 0,
    thickness: 0.035,
    mass: 0.25,
  });
  const drawn = radio.uses.drawn;
  assert.equal(drawn?.draw?.limits?.height?.source, "The specimen has a height.");
  assert.equal(drawn?.bindings?.height, 0);
});
