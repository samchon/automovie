import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeTurnstile } from "./AutoMovieArchetypeTurnstile";

test("lengthens the key blade alone and keeps the bow on the grip axis", () => {
  for (const bladeLength of [0.033, 0.041]) {
    const size = {
      kind: "key", bowSize: 0.026, bladeLength, bladeWidth: 0.009, keyThickness: 0.003,
      build: { gripPlace: 0.25 }, mass: 0.012,
    } as const;
    const colors = { bow: "#314159", blade: "#746215" };
    const key = prepareArchetype(AutoMovieArchetypeAccessHardware.create({ ...size, id: "latch", colors }, 7));
    assert.equal(key.model.id, "latch");
    for (const color of Object.values(colors))
      assert.ok(key.model.materials.some(({ baseColor }) => baseColor.hex === color));
    assertNear(archetypeExtent(key.reader, "x", ["blade"]).low, 0.013, "blade root");
    assertNear(archetypeExtent(key.reader, "z", ["blade"]).size, 0.009, "blade width");
    assertNear(key.affordance("bowGrip").aperture!, 0.003, "bow thickness");
    readPart(AutoMovieArchetypeAccessHardware.part(size), (part) => {
      assertNear(part.weigh().mass, 0.012, "key mass");
      for (const [name, x] of [["tip", 0.013 + bladeLength], ["bladeAxis", 0.013 + bladeLength / 2]] as const) {
        const at = key.site(name);
        assertTriple([at.x, at.y, at.z], [x, 0.0015, 0], name);
        part.stands(name, [x, 0.0015, 0]);
      }
      const grip = key.site("bowGrip");
      assertTriple([grip.x, grip.y, grip.z], [0.0065, 0.0015, 0], "pinch centre");
      part.stands("bowGrip", [0.0065, 0.003, 0], [0, 1, 0]);
    });
  }
});

test("keeps a card's two contacts on the edge and the printed face", () => {
  for (const cardWidth of [0.09, 0.1]) {
    const size = {
      kind: "keycard", cardWidth, cardHeight: 0.06, cardThickness: 0.001, mass: 0.006,
      build: { cardTap: 0.3, cardPinch: 0.7 },
    } as const;
    const card = prepareArchetype(AutoMovieArchetypeAccessHardware.create({ ...size, colors: { card: "#186534" } }, 4));
    assert.ok(card.model.materials.some(({ baseColor }) => baseColor.hex === "#186534"));
    assertNear(card.affordance("pinch").length!, 0.042, "pinched edge");
    assertNear(card.affordance("tapFace").width!, cardWidth / 2, "reader area");
    readPart(AutoMovieArchetypeAccessHardware.part(size), (part) => {
      part.spans([-cardWidth / 2, 0, -0.03], [cardWidth / 2, 0.001, 0.03]);
      for (const [name, expected] of [
        ["pinch", [-cardWidth / 2, 0.0005, 0]], ["tapFace", [0.3 * cardWidth, 0.001, 0]],
      ] as const) {
        const at = card.site(name);
        assertTriple([at.x, at.y, at.z], expected, name);
        assertTriple(part.port(name).at, expected, name);
      }
    });
  }
});

test("presses only the chosen key below the reader on a measured access plate", () => {
  const size = {
    kind: "accessKeypad", plateWidth: 0.11, plateHeight: 0.16, plateDepth: 0.024,
    keySize: 0.02, keyPitch: 0.028, travel: 0.002, mass: 0.32,
    build: { keyHeight: 0.22, readerHeight: 0.12, readerWidth: 0.7 },
  } as const;
  const colors = { reader: "#728420", housing: "#531680", key: "#357580", enter: "#148095" };
  const pad = prepareArchetype(AutoMovieArchetypeAccessHardware.create({ ...size, colors }, 5));
  for (const color of Object.values(colors))
    assert.ok(pad.model.materials.some(({ baseColor }) => baseColor.hex === color));
  assertNear(pad.affordance("mountPlane").width!, 0.11, "wall plate");
  assertNear(pad.affordance("mountPlane").depth!, 0.16, "plate height");
  assertNear(archetypeExtent(pad.reader, "x", ["keys5Cap"]).size, 0.02, "cap");
  readPart(AutoMovieArchetypeAccessHardware.part(size), (part) => {
    part.stands("cardZone", [0, 0.056, 0.0264], [0, 0, 1]);
    for (const pressed of ["keys1", "enterKey"] as const)
      for (const stroke of [0, 0.001, 0.002]) {
        const state = { [pressed]: [stroke] };
        const reader = pad.site("cardZone", state);
        assertTriple([reader.x, reader.y, reader.z], [0, 0.056, 0.0264], "reader");
        for (const [name, x, y] of [
          ["keys1", -0.028, 0.028], ["keys5", 0, 0], ["keys0", 0, -0.056], ["enterKey", 0.028, -0.056],
        ] as const) {
          const z = 0.0284 - (name === pressed ? stroke : 0);
          assertNear(pad.affordance(name).travel!, 0.002, name);
          assertNear(archetypeExtent(pad.reader, "z", [`${name}Cap`], state).high, z, name);
          assertTriple(part.port(`${name}Face`, { [pressed]: stroke }).at, [x, y, z], name);
        }
      }
  });
});

test("moves a doorbell button within a fixed mounting plate", () => {
  const size = {
    kind: "doorbell", plateWidth: 0.07, plateHeight: 0.1, plateDepth: 0.018,
    buttonDiameter: 0.024, buttonDepth: 0.008, travel: 0.003, mass: 0.1,
  } as const;
  const bell = prepareArchetype(AutoMovieArchetypeAccessHardware.create(size, 4));
  assertNear(bell.affordance("button").travel!, 0.003, "stroke");
  assertNear(archetypeExtent(bell.reader, "x", ["buttonCap"]).size, 0.024, "button width");
  readPart(AutoMovieArchetypeAccessHardware.part(size), (part) => {
    for (const button of [0, 0.0015, 0.003]) {
      const z = 0.026 - button;
      assertNear(archetypeExtent(bell.reader, "z", ["buttonCap"], { button: [button] }).high, z, "travel");
      assertTriple(part.port("buttonFace", { button }).at, [0, 0, z], "button");
      assertTriple(part.port("mountPlane", { button }).at, [0, 0, 0], "plate");
    }
  });
});

test("tracks the centre of a tripod arm with and without a far cabinet", () => {
  for (const farCabinet of [false, true]) {
    const size = { ...AutoMovieArchetypeTurnstile.REFERENCE.tripod, kind: "tripod", farCabinet } as const;
    const gate = prepareArchetype(AutoMovieArchetypeTurnstile.create(size, 7));
    const end = archetypeExtent(gate.reader, "x");
    assertNear(end.low, -0.495, "near edge");
    // The round end reaches one arm radius beyond the 0.2 m shaft end.
    assertNear(end.high, farCabinet ? 0.495 : 0.218, "far edge");
    assertNear(gate.affordance("armBar").aperture!, 0.036, "bar diameter");
    readPart(AutoMovieArchetypeTurnstile.part(size), (part) => {
      for (const barrierArm of [0, 60, 120]) {
        const angle = barrierArm * Math.PI / 180;
        // The shaft bisects X and -Y, so the horizontal loss equals the drop.
        const drop = 0.2325 * (1 - Math.cos(angle)) / 2;
        const expected = [0.0125 - drop, 0.85 - drop, 0.2325 * Math.sin(angle) / Math.SQRT2] as const;
        const state = { barrierArm: [barrierArm], release: [1] };
        const at = gate.site("armBar", state);
        assertTriple([at.x, at.y, at.z], expected, "bar");
        assertTriple(part.port("armBar", { barrierArm, release: 1 }).at, expected, "part bar");
        const reader = gate.site("cardReader", state);
        assertTriple([reader.x, reader.y, reader.z], [-0.385, 1.03, -0.265], "reader");
      }
    });
  }
});

test("latches both flaps and swings their faces clear of a measured centre gap", () => {
  const size = {
    ...AutoMovieArchetypeTurnstile.REFERENCE.flap, kind: "flap", leafGap: 0.04, build: { swing: 78 },
  } as const;
  const gate = prepareArchetype(AutoMovieArchetypeTurnstile.create({ ...size, colors: { leaves: "#534201" } }, 8));
  assert.ok(gate.model.materials.some(({ baseColor }) => baseColor.hex === "#534201"));
  assertNear(gate.affordance("passageCorridor").width!, 0.578, "between the posts");
  const assembly = AutoMovieArchetypeTurnstile.part(size);
  for (const side of ["left", "right"] as const)
    assertPartPlay.catchAtRest(assembly, `${side}PaddleLeaf`, 39, "release");
  readPart(assembly, (part) => {
    for (const swing of [0, 39, 78]) {
      const state = { leftPaddleLeaf: [swing], rightPaddleLeaf: [swing], release: [1] };
      const controls = { leftPaddleLeaf: swing, rightPaddleLeaf: swing, release: 1 };
      const cos = Math.cos(swing * Math.PI / 180);
      const sin = Math.sin(swing * Math.PI / 180);
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        assertNear(gate.affordance(`${side}PaddleLeaf`).travel!, 78, side);
        const x = archetypeExtent(gate.reader, "x", [`leaf-${side}`], state);
        assertNear((x.low + x.high) / 2, sign * (0.307 - 0.1435 * cos), "pane centre");
        const z = archetypeExtent(gate.reader, "z", [`leaf-${side}`], state);
        assertNear(z.high, 0.287 * sin + 0.006 * cos, "far corner");
        assertTriple(part.port(`${side}LeafFace`, controls).at, [
          sign * (0.307 - 0.1435 * cos - 0.006 * sin), 0.55, 0.1435 * sin - 0.006 * cos,
        ], "entry face");
      }
    }
  });
});
