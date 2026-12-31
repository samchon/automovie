import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAtm } from "./AutoMovieArchetypeAtm";
import { AutoMovieArchetypeBellFrame } from "./AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeFloorHazardPatch } from "./AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeJerseyBarrier } from "./AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwitch } from "./AutoMovieArchetypeSwitch";

test("keeps the physical rope under the grip on both straight and hanging runs", () => {
  for (const sag of [0, 0.08, 0.2]) {
    const size = {
      ...AutoMovieArchetypeRopeStanchions.REFERENCE, height: 1.1, length: 2, post: 0.08, base: 0.38,
      ropeDiameter: 0.04, ...(sag ? { sag } : {}),
    };
    const run = prepareArchetype(AutoMovieArchetypeRopeStanchions.create(size, 5));
    const at = run.site("rope");
    assertTriple([at.x, at.y, at.z], [0, 1.08 - sag, 0.19], "grip");
    const span = archetypeExtent(run.reader, "y", ["rope"]);
    assertNear(span.high, 1.1, "post attachment");
    assertNear(span.low, 1.06 - sag, "underside at the hand");
  }
});

test("sets each ATM slot on its signed side and reports a rise beyond the card distance", () => {
  const keypad = { ...AutoMovieArchetypeAtm.BUILD.keypad, height: 0.8 };
  const slots = {
    ...AutoMovieArchetypeAtm.BUILD.slots,
    cardReader: { ...AutoMovieArchetypeAtm.BUILD.slots.cardReader, fromKey: 0.25, y: 0.95 },
    cash: { ...AutoMovieArchetypeAtm.BUILD.slots.cash, fromKey: 0.2, y: 0.8 },
    receipt: { ...AutoMovieArchetypeAtm.BUILD.slots.receipt, fromKey: 0.5, y: 1.2 },
  };
  const size = { sizes: "specimen", width: 0.85, height: 1.6, depth: 0.7, mass: 295 } as const;
  const atm = prepareArchetype(AutoMovieArchetypeAtm.create({ ...size, build: { keypad, slots } }, 7));
  readPart(AutoMovieArchetypeAtm.part({ ...size, build: { keypad, slots } }), (part) => {
    for (const [name, expected] of [
      ["cardReader", [0.2, 0.95, 0.372]], ["cash", [-0.2, 0.8, 0.372]], ["receipt", [0.3, 1.2, 0.354]],
    ] as const) {
      const p = atm.site(name);
      assertTriple([p.x, p.y, p.z], expected, name);
      assertTriple(part.port(name).at, expected, name);
    }
  });
  const build = { keypad, slots: { ...slots, cardReader: { ...slots.cardReader, fromKey: 0.14 } } };
  const failed = openPartFixture({ cabinet: AutoMovieArchetypeAtm.part({ ...size, build }) });
  try {
    const result = failed.compiler.model.product({ target: "part-model", id: "cabinet" }, { type: "scene" });
    assert.ok("errors" in result);
    assert.ok(result.errors.some((error) => /perpendicular offset/.test(error.reason)
      && JSON.stringify(error).includes("cardReaderX")), JSON.stringify(result.errors));
  } finally {
    failed.close();
  }
  assert.throws(() => prepareArchetype(AutoMovieArchetypeAtm.create({ ...size, build }, 7)), /distance|reach|cast/i);
});

/** Read the compiler's actual endpoints before posing a joint at its stop. */
function travel(part: IAutoMoviePartAssembly, name: string) {
  const fixture = openPartFixture({ joint: part });
  try {
    const joints = requireArchetypeFixture(fixture.compiler.model.product(
      { target: "part-model", id: "joint" }, { type: "joints" },
    ));
    const range = joints.find(({ id }) => id.endsWith(name))?.axes[0]?.range;
    assert.ok(range);
    return range;
  } finally {
    fixture.close();
  }
}

test("checks both rocker stops against the wall clearance of the drawn switch", () => {
  const size = {
    kind: "rocker", height: 1.2, size: 0.1, width: 0.045, faceDepth: 0.008,
    plateDepth: 0.025, margin: 0.016, mass: 0.12,
  } as const;
  const rocker = prepareArchetype(AutoMovieArchetypeSwitch.create({ ...size, tilt: 20 }, 7));
  assertArchetypeFault(AutoMovieArchetypeSwitch.create({ ...size, tilt: 45 }, 7), "A pressed end stays off the wall.");
  const assembly = AutoMovieArchetypeSwitch.part({ ...size, tilt: 45 });
  const range = travel(assembly, "press");
  readPart(assembly, (part) => {
    for (const [id, sign] of [["upper", 1], ["lower", -1]] as const) {
      const press = 20 * sign;
      const at = rocker.site(id, { press: [press] });
      const pressed = part.port(id, { press }).at;
      assertTriple([at.x, at.y, at.z], pressed, id);
      const end = range[sign === 1 ? 1 : 0];
      assert.ok(Math.abs(end - sign * 30) <= 1e-12);
      const stop = part.port(id, { press: end }).at;
      assertNear(stop[2], 0.025 + 0.008 * Math.sqrt(0.75) - 0.0125, "contact limit");
      part.refuses({ press: sign * 30.01 });
    }
  });
});

test("checks both barrier edges and the meeting limit of its two lower faces", () => {
  const size = {
    length: 2.5, width: 0.6, top: 0.18, height: 0.85, curb: 0.075,
    lowerFace: 0.32, massPerMetre: 700, colors: { block: "#6c6655" },
  };
  const straight = { ...size, lowerAngle: 90 };
  const wall = prepareArchetype(AutoMovieArchetypeJerseyBarrier.create(straight, 7));
  const face = archetypeExtent(wall.reader, "z", ["lower"]);
  assertNear(face.low, 0, "back corner");
  assertNear(face.high, 0.6, "front corner");
  const barrier = AutoMovieArchetypeJerseyBarrier.part(straight);
  const fixture = openPartFixture({ barrier });
  try {
    assertNear(fixture.weigh("barrier").mass, 1750, "linear mass");
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { target: "part-model", id: "barrier" }, { type: "scene" },
    ));
    assert.ok(scene.materials.some(({ baseColor }) => baseColor.hex === "#6c6655"));
    assertTriple(fixture.port("barrier", "edge").at, [0, 0.85, 0.39], "top edge");
  } finally {
    fixture.close();
  }
  for (const lowerFace of [0.3, 0.32]) {
    const crossing = { ...size, lowerAngle: 45, lowerFace };
    refusePart(AutoMovieArchetypeJerseyBarrier.part(crossing), /lower faces/);
    assertArchetypeFault(AutoMovieArchetypeJerseyBarrier.create(crossing, 7), /lower faces/);
  }
});

test("keeps a rotating clapper clear between both limits and rejects a short vertical reach", () => {
  const size = { ...AutoMovieArchetypeBellFrame.REFERENCE, bellTravel: 35, clapperTravel: 28 };
  const short = { ...size, clapperLength: 0.4 };
  assertArchetypeFault(AutoMovieArchetypeBellFrame.create(short, 8), /hangs down to the lip/);
  refusePart(AutoMovieArchetypeBellFrame.part(short), /hangs down to the lip/);
  const bells = openPartFixture({ frame: AutoMovieArchetypeBellFrame.part(size) });
  try {
    const ref = { target: "part-model", id: "frame" } as const;
    const { parts } = requireArchetypeFixture(bells.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(bells.compiler.model.prepare(ref, { tables: ["gap"], sites: [] }));
    const bell = reader.joints.find(({ id }) => id.endsWith("bell"));
    const clapper = reader.joints.find(({ id }) => id.endsWith("clapper"));
    assert.ok(bell && clapper);
    const ball = parts.filter(({ id }) => id.includes("clapper") && !id.includes("rod")).map(({ id }) => id);
    const rim = parts.filter(({ id }) => id.includes("bell-lip")).map(({ id }) => id);
    assert.ok(ball.length && rim.length);
    for (const angle of [-14, 0, 14]) {
      const gaps = [-35, 0, 35].map((tilt) => requireArchetypeFixture(reader.read({
        type: "gap", from: ball, to: rim, state: { [bell.id]: [tilt], [clapper.id]: [angle] },
      })).metres);
      assert.ok(gaps.every((gap) => gap > 0.1), "clear of the flare");
      assertNear(gaps[0]!, gaps[1]!, "negative swing");
      assertNear(gaps[2]!, gaps[1]!, "positive swing");
    }
  } finally {
    bells.close();
  }
});

test("maintains mirrored sign panels at intermediate folds alongside a fixed water surface", () => {
  const { wetFloorSign, puddle } = AutoMovieArchetypeFloorHazardPatch.REFERENCE;
  readPart(AutoMovieArchetypeFloorHazardPatch.part({ ...wetFloorSign, kind: "wetFloorSign" }), (part) => {
    for (const fold of [0, 5, 10]) {
      assertNear(part.follows("backFold", "frontFold", fold), fold, "paired folds");
      part.shifts("signGrip", { frontFold: fold }, [0, 0, 0]);
    }
  });
  readPart(AutoMovieArchetypeFloorHazardPatch.part({ kind: "puddle", footprint: puddle.footprint, thickness: 0.008 }), (part) => {
    assertNear(part.port("center").at[1], 0.008, "water plane");
    part.omits("frontFold", "backFold");
  });
});

test("keeps a pole upright and separates loop opening from tape thickness", () => {
  readPart(AutoMovieArchetypeHandhold.part({ kind: "pole", sizes: "specimen", height: 2.2, diameter: 0.04, mass: 7 }), (part) => {
    part.stands("pole", [0, 1.1, 0], [0, 0, 1]);
    part.omits("swing");
  });
  for (const [opening, tape] of [[0.14, 0.024], [0.16, 0.024], [0.16, 0.03]] as const) {
    const strap = AutoMovieArchetypeHandhold.part({
      kind: "strap", sizes: "specimen", height: 2.15, diameter: 0.045, length: 0.37, run: 1.2,
      tape, mass: 4, build: { loop: 0.13, opening, swing: 33 },
    });
    const fixture = openPartFixture({ strap });
    try {
      const ref = { target: "part-model", id: "strap" } as const;
      const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
      const grip = scene.parts.filter(({ id }) => id.includes("grip")).map(({ id }) => id);
      assert.ok(grip.length);
      const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
      assertNear(archetypeExtent(reader, "x", grip).size, opening, "loop opening");
      assertNear(archetypeExtent(reader, "z", grip).size, tape, "grip diameter");
      assertTriple(fixture.port("strap", "strap").at, [0, 1.78, 0], "grip position");
    } finally {
      fixture.close();
    }
  }
});

test("keeps rider and grip frames on the seesaw when its depth and pivot change", () => {
  for (const [beamDepth, pivot] of [[0.16, 0.7], [0.24, 0.7], [0.16, 0.75], [0.24, 0.75]] as const) {
    const seesaw = AutoMovieArchetypeSeesaw.part({ length: 3.2, beamDepth, pivot, seatThickness: 0.04, seatDepth: 0.3 });
    const range = travel(seesaw, "beam");
    readPart(seesaw, (part) => {
      const limit = Math.asin(pivot / Math.hypot(1.6, beamDepth / 2)) - Math.atan(beamDepth / 3.2);
      for (const sign of [-1, 1]) {
        const beam = range[sign === 1 ? 1 : 0];
        assert.ok(Math.abs(beam - sign * limit * 180 / Math.PI) <= 1e-12);
        part.refuses({ beam: beam + sign * 0.01 });
        for (const [side, end] of [["front", 1], ["rear", -1]] as const) {
          for (const fraction of [0.5, 1]) {
            const angle = sign * limit * fraction;
            const c = Math.cos(angle);
            const s = Math.sin(angle);
            const state = { beam: beam * fraction };
            const seat = part.port(side + "Seat", state);
            assertTriple(seat.out, [0, c, s], "rider up");
            assertTriple(seat.along, [-end, 0, 0], "rider facing the post");
            for (const [grip, x] of [["LeftGrip", -end * 0.12], ["RightGrip", end * 0.12]] as const) {
              const handle = part.port(side + grip, state);
              const dy = handle.at[1] - seat.at[1];
              const dz = handle.at[2] - seat.at[2];
              assert.ok(dy * seat.out[1] + dz * seat.out[2] > 0, "handle above its seat");
              assertNear(handle.at[0], x, grip);
              assertNear(dy * c + dz * s, 0.45, "handle rise");
              assertNear(dz * c - dy * s, -end * 0.15, "handle inset");
              assertTriple(handle.out, [0, -end * s, end * c], "grip normal");
              assertTriple(handle.along, [1, 0, 0], "handle axis");
            }
          }
        }
        const lower = part.port(sign === 1 ? "frontSeat" : "rearSeat", { beam });
        assertNear(lower.at[1], (beamDepth + 0.04) * Math.cos(limit) + 0.3 * Math.sin(limit), "seat above contact");
      }
    });
  }
});
