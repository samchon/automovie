import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../../internal/test/archetypes/buildPart";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

test("keeps the microwave door at its angle while each recessed key travels alone", () => {
  const size = {
    height: 0.32, width: 0.54, depth: 0.42, mass: 23,
    cavityHeight: 0.2, cavityWidth: 0.34, cavityDepth: 0.3,
    build: {
      floor: 0.052, swing: 84, side: 0.04, door: 0.024, gap: 0.003,
      handle: { length: 0.19, radius: 0.008, inset: 0.027, stand: 0.04 },
      keys: { rows: 3, columns: 2, pitch: 0.04, size: 0.026, depth: 0.003, travel: 0.002 },
    },
  };
  const colors = { body: "#962244", dark: "#101020", metal: "#704821", key: "#203016" };
  const oven = prepareArchetype(AutoMovieArchetypeMicrowave.create({ ...size, sizes: "specimen", id: "oven", colors }, 6));
  assert.equal(oven.model.id, "oven");
  for (const color of Object.values(colors))
    assert.ok(oven.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  assertNear(Object.values(oven.model.masses).reduce((a, b) => a + b, 0), 23, "mass");
  assertNear(archetypeExtent(oven.reader, "y", ["side"]).size, 0.2, "inside height");
  assertNear(archetypeExtent(oven.reader, "z", ["back"]).size, 0.096, "behind cavity");
  assertNear(oven.affordance("door").travel!, 84, "door stop");
  assertNear(oven.affordance("doorGrip").length!, 0.19, "grip length");
  assert.equal(oven.model.affordances.filter(({ id }) => /^key\d+$/.test(id)).length, 6);
  readPart(AutoMovieArchetypeMicrowave.part(size), (part) => {
    for (const door of [0, 42, 84]) {
      const theta = door * Math.PI / 180;
      const expected = [
        -0.27 + 0.35 * Math.cos(theta) - 0.04 * Math.sin(theta), 0.16,
        0.42 + 0.35 * Math.sin(theta) + 0.04 * Math.cos(theta),
      ] as const;
      for (const key of ["key1", "key6"] as const)
        for (const travel of [0, 0.001, 0.002]) {
          const state = { door: [door], [key]: [travel] };
          const grip = oven.site("doorGrip", state);
          assertTriple([grip.x, grip.y, grip.z], expected, "door grip");
          assertTriple(part.port("doorGrip", { door, [key]: travel }).at, expected, "part grip");
          const inside = oven.site("inside", state);
          assertTriple([inside.x, inside.y, inside.z], [-0.06, 0.052, 0.246], "cavity floor");
          assertNear(oven.affordance(key).travel!, 0.002, key);
          for (const [name, x, y] of [["key1", 0.17, 0.2], ["key6", 0.21, 0.12]] as const) {
            const z = 0.423 - (name === key ? travel : 0);
            assertNear(archetypeExtent(oven.reader, "z", [`${name}-cap`], state).high, z, name);
            assertTriple(part.port(name + "Face", { door, [key]: travel }).at, [x, y, z], name);
          }
        }
    }
  });
});

test("rejects a missing row or fractional column without losing the independent controls", () => {
  const session = new AutoMovieCompiler();
  try {
    for (const [axis, value, suffix] of [["rows", 0, "Rows"], ["columns", 1.5, "Columns"]] as const) {
      const oven = { build: { keys: { ...AutoMovieArchetypeMicrowave.BUILD.keys, [axis]: value } } };
      const machine = {
        mass: 335,
        build: { keypad: { ...AutoMovieArchetypeVendingMachine.BUILD.keypad, [axis]: value } },
      };
      for (const [model, part, prefix, survivors] of [
        [AutoMovieArchetypeMicrowave.create(oven, 6), AutoMovieArchetypeMicrowave.part(oven), "key", ["inside", "doorGrip"]],
        [AutoMovieArchetypeVendingMachine.create(machine, 6), AutoMovieArchetypeVendingMachine.part(machine), "keypad", ["tray1", "flapFace", "bin"]],
      ] as const) {
        const result = archetypeFamilyCompiler.model.compile(model);
        assert.ok(!result.success && result.value);
        const finding = [[prefix + suffix, value]];
        assert.deepEqual(result.errors.map(({ segments, value }) => [segments.at(-1), value]), finding);
        const assembled = buildPart(session, part);
        assert.deepEqual(assembled.told, finding);
        for (const output of [result.value.model, assembled.model]) {
          const names = output.affordances.map(({ id }) => id);
          for (const site of survivors) assert.ok(names.includes(site), site);
          assert.ok(!names.some((id) => /^key\d+(Face)?$/.test(id)));
          assert.ok(output.parts.every(({ id }) => !/key\d+-cap|keypad/.test(id)));
        }
      }
    }
  } finally {
    session.close();
  }
});

test("opens a measured oven clear of its rack while the hob and knob axes stay put", () => {
  const size = {
    height: 0.94, width: 0.72, depth: 0.7, mass: 74,
    build: {
      wall: 0.04, plinth: 0.08, door: 0.06, swing: 82, gap: 0.004, fascia: 0.12,
      rack: { height: 0.21, thickness: 0.012 },
      handle: { length: 0.45, radius: 0.012, mount: 0.007, drop: 0.056, reach: 0.04 },
      knob: { ...AutoMovieArchetypeRange.BUILD.knob, turn: 190 },
      zones: [{ diameter: 0.16, x: 0.25, z: -0.25, knob: 0.2 }],
    },
  };
  const colors = { body: "#962244", dark: "#100020", metal: "#704825", knob: "#529011" };
  const range = prepareArchetype(AutoMovieArchetypeRange.create({ ...size, sizes: "specimen", id: "cooker", colors }, 7));
  assert.equal(range.model.id, "cooker");
  for (const color of Object.values(colors))
    assert.ok(range.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  assertNear(Object.values(range.model.masses).reduce((a, b) => a + b, 0), 74, "mass");
  assertNear(range.affordance("ovenDoor").travel!, 82, "hinge stop");
  assertNear(range.affordance("knob1").travel!, 190, "dial stop");
  assertNear(range.affordance("ovenGrip").length!, 0.45, "grip");
  assert.equal(range.model.affordances.some(({ id }) => id === "zone2"), false);
  assertNear(archetypeExtent(range.reader, "y", ["rack"]).size, 0.012, "rack thickness");
  readPart(AutoMovieArchetypeRange.part(size), (part) => {
    for (const ovenDoor of [0, 41, 82]) {
      const knob1 = ovenDoor === 0 ? 0 : ovenDoor === 41 ? 95 : 190;
      const state = { ovenDoor: [ovenDoor], knob1: [knob1] };
      const theta = ovenDoor * Math.PI / 180;
      const centre = [
        0, 0.08 + 0.68 * Math.cos(theta) - 0.04 * Math.sin(theta),
        0.7 + 0.68 * Math.sin(theta) + 0.04 * Math.cos(theta),
      ] as const;
      for (const [name, expected] of [
        ["ovenGrip", centre], ["rack", [0, 0.33, 0.34]], ["zone1", [0.18, 0.94, 0.16]],
      ] as const) {
        const at = range.site(name, state);
        assertTriple([at.x, at.y, at.z], expected, name);
        assertTriple(part.port(name, { ovenDoor, knob1 }).at, expected, name);
      }
      const gap = requireArchetypeFixture(range.reader.read({
        type: "gap", state, from: ["oven-handle"], to: ["rack"],
      }));
      assert.ok(gap.metres > 0.06, "rack stays inside, grip stays outside");
      assertTriple(part.port("knob1Face", { ovenDoor, knob1 }).at, [0.144, 0.88, 0.725], "knob");
    }
  });
});

test("keeps empty trays available and refuses fractional packet lanes", () => {
  const size = (columns: number) => ({
    width: 1.2, height: 1.95, depth: 0.9, mass: 335,
    build: { goods: { ...AutoMovieArchetypeVendingMachine.BUILD.goods, columns } },
  });
  const empty = prepareArchetype(AutoMovieArchetypeVendingMachine.create({ ...size(0), sizes: "specimen" }));
  assert.ok(empty.model.parts.every(({ id }) => !id.startsWith("packet-")));
  const tray = empty.site("tray1");
  readPart(AutoMovieArchetypeVendingMachine.part(size(0)), (part) => {
    assertTriple(part.port("tray1").at, [tray.x, tray.y, tray.z], "empty tray");
  });
  for (const columns of [-1, 1.5]) {
    const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeVendingMachine.create({ ...size(columns), sizes: "specimen" }));
    assert.ok(
      !result.success && result.errors.some(
        (error) => error.segments.includes("lanes") || error.reason.includes("lanes"),
      ),
      JSON.stringify(result.success ? [] : result.errors),
    );
    assert.ok(result.value);
    assert.deepEqual(result.errors.map(({ segments, value }) => [segments.at(-1), value]), [["lanes", columns]]);
    assert.ok(result.value.model.parts.every(({ id }) => !id.startsWith("packet-")));
    const names = result.value.model.affordances.map(({ id }) => id);
    for (const site of ["tray1", "tray6", "key1", "bin"]) assert.ok(names.includes(site), site);
    refusePart(AutoMovieArchetypeVendingMachine.part(size(columns)), /lanes/i);
  }
});

test("withdraws trays and all packet lanes before evaluating their pitch", () => {
  for (const count of [2, 0, -1, 1.5, 0x1_0000_0000]) {
    const declaration = AutoMovieArchetypeVendingMachine.create({
      width: 1.2, height: 1.95, depth: 0.9, mass: 335, sizes: "specimen",
      build: {
        trays: { ...AutoMovieArchetypeVendingMachine.BUILD.trays, count },
        goods: { ...AutoMovieArchetypeVendingMachine.BUILD.goods, columns: 3 },
      },
    });
    const result = archetypeFamilyCompiler.model.compile(declaration);
    assert.ok(result.value);
    assert.deepEqual(result.success ? [] : result.errors.map(({ segments, value }) =>
      [segments.at(-1), value]), count === 2 || count === 0 ? [] : [["trays", count]]);
    const { parts, affordances } = result.value.model;
    const rows = count === 2 ? 2 : 0;
    assert.equal(parts.filter(({ id }) => id.startsWith("tray")).length, rows);
    assert.equal(parts.filter(({ id }) => id.startsWith("packet-")).length, rows * 3);
    const names = affordances.map(({ id }) => id);
    assert.deepEqual(names.filter((id) => /^tray\d+$/.test(id)).sort(), rows ? ["tray1", "tray2"] : []);
    for (const name of ["key1", "flap", "flapFace", "bin"] as const) assert.ok(names.includes(name), name);
    if (count === 2) {
      // The window starts at 0.6 m. Two trays divide the 1.32 m below the roof equally.
      for (const [id, y] of [["tray1", 0.62], ["tray2", 1.28]] as const) {
        const tray = affordances.find((site) => site.id === id);
        assert.ok(tray);
        assertNear(tray.frame.translation.y, y, id);
      }
    }
  }
});

test("keeps the vending display between the slots and above independently moving keys", () => {
  const { trays, goods, keypad, display } = AutoMovieArchetypeVendingMachine.BUILD;
  const size = {
    width: 1.2, height: 1.95, depth: 0.9, mass: 335,
    build: {
      trays: { ...trays, count: 4 }, controls: 0.28, goods: { ...goods, columns: 5 },
      keypad: { ...keypad, rows: 3, columns: 3, travel: 0.002 },
      display: { ...display, y: 1.48, recess: 0.008 },
    },
  };
  const colors = {
    cabinet: "#914217", trim: "#212243", glass: "#115599", display: "#304815", key: "#121438", tray: "#627451",
  };
  const packets: [string, string, string] = ["#e45051", "#dd7804", "#4783ae"];
  const machine = prepareArchetype(AutoMovieArchetypeVendingMachine.create({
    ...size, id: "snacks", sizes: "specimen", colors, packetColors: packets,
  }, 6));
  assert.equal(machine.model.id, "snacks");
  assertNear(Object.values(machine.model.masses).reduce((a, b) => a + b, 0), 335, "loaded mass");
  for (const color of [...Object.values(colors), ...packets])
    assert.ok(machine.model.materials.some(({ baseColor }) => baseColor.hex === color), color);
  assert.equal(machine.model.parts.filter(({ id }) => id.startsWith("packet-")).length, 20);
  // Five equal lanes between -0.57 m and +0.32 m. The first packet uses the third colour.
  const swatches = [packets[2], packets[0], packets[1]];
  for (const [level, y] of [0.62, 0.95, 1.28, 1.61].entries())
    for (const [lane, x] of [-0.481, -0.303, -0.125, 0.053, 0.231].entries()) {
      const key = `packet-${lane + 1}-${level + 1}`;
      const packet = machine.model.parts.find(({ id }) => id === key);
      assert.ok(packet, key);
      assertNear(archetypeExtent(machine.reader, "y", [key]).low, y, key);
      const span = archetypeExtent(machine.reader, "x", [key]);
      assertNear(span.low, x - 0.03, key);
      assertNear(span.high, x + 0.03, key);
      const material = machine.model.materials.find(({ id }) => id === packet.material);
      assert.equal(material?.baseColor.hex, swatches[(lane + level) % 3], key);
    }
  assert.equal(machine.model.affordances.filter(({ id }) => /^key\d+$/.test(id)).length, 9);
  assert.equal(machine.model.affordances.filter(({ id }) => /^tray\d+$/.test(id)).length, 4);
  readPart(AutoMovieArchetypeVendingMachine.part(size), (part) => {
    for (const [name, expected] of [
      ["face", [0.46, 1.48, 0.442]], ["side", [0.6, 0.975, 0]], ["bin", [-0.125, 0.25, 0.275]],
      ["tray1", [-0.125, 0.62, -0.07]], ["tray4", [-0.125, 1.61, -0.07]],
      ["coinSlot", [0.46, 0.97, 0.45]], ["noteSlot", [0.46, 1.35, 0.45]], ["cardReader", [0.46, 1.05, 0.45]],
    ] as const) {
      const at = machine.site(name);
      assertTriple([at.x, at.y, at.z], expected, name);
      assertTriple(part.port(name).at, expected, name);
    }
    for (const [flap, key9] of [[0, 0], [35, 0.001], [70, 0.002]] as const) {
      const state = { flap: [flap], key9: [key9] };
      const theta = flap * Math.PI / 180;
      const expected = [
        -0.11, 0.45 - 0.0985 * Math.cos(theta) - 0.01 * Math.sin(theta),
        0.44 + 0.01 * Math.cos(theta) - 0.0985 * Math.sin(theta),
      ] as const;
      const at = machine.site("flapFace", state);
      assertTriple([at.x, at.y, at.z], expected, "retrieval flap");
      assertTriple(part.port("flapFace", { flap, key9 }).at, expected, "part flap");
      assertNear(archetypeExtent(machine.reader, "z", ["key9-cap"], state).high, 0.45 - key9, "pressed");
      assertNear(archetypeExtent(machine.reader, "z", ["key1-cap"], state).high, 0.45, "neighbour");
      assertTriple(part.port("key9Face", { flap, key9 }).at, [0.49, 1.17, 0.45 - key9], "part key");
    }
  });
});
