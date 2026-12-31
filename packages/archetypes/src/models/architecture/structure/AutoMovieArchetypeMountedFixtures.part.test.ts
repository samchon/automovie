import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAtm } from "./AutoMovieArchetypeAtm";
import { AutoMovieArchetypeBar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeBoard } from "./AutoMovieArchetypeBoard";
import { AutoMovieArchetypeClimbingHold } from "./AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSwitch } from "./AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeValve } from "./AutoMovieArchetypeValve";

test("preserves physical measures and distinct high-detail surfaces across mounted fixtures", (): void => {
  assertPartDualDetail({
    highBar: AutoMovieArchetypeBar.part({ kind: "high" }),
    grabBar: AutoMovieArchetypeBar.part({ kind: "grab", wall: "side" }),
    railBar: AutoMovieArchetypeBar.part({ kind: "rail" }),
    whiteboard: AutoMovieArchetypeBoard.part({ kind: "whiteboard" }),
    noticeBoard: AutoMovieArchetypeBoard.part({ kind: "noticeBoard" }),
    climbingHold: AutoMovieArchetypeClimbingHold.part(),
    poleHandhold: AutoMovieArchetypeHandhold.part({ kind: "pole" }),
    strapHandhold: AutoMovieArchetypeHandhold.part({ kind: "strap" }),
    rockerSwitch: AutoMovieArchetypeSwitch.part({ kind: "rocker" }),
    callButton: AutoMovieArchetypeSwitch.part({ kind: "button" }),
    valve4in: AutoMovieArchetypeValve.part({ model: "4in" }),
    atm: AutoMovieArchetypeAtm.part(),
    payStation: AutoMovieArchetypePayStation.part(),
    ropeStanchions: AutoMovieArchetypeRopeStanchions.part(),
    saggingRopeStanchions: AutoMovieArchetypeRopeStanchions.part({ sag: 0.25 }),
  });
});

test("places bars, boards, climbing holds and rope stanchions at their authored landmarks", (): void => {
  readPart(AutoMovieArchetypeBar.part({ kind: "grab", wall: "rear", height: 0.9, diameter: 0.04 }), (part) => {
    assert.deepEqual(part.sites(), ["bar"]);
    part.stands("bar", [0, 0.88, 0], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 2.5) <= 1e-6);
  });

  readPart(AutoMovieArchetypeBoard.part({ kind: "blackboard", size: "4x8ft" }), (part) => {
    assert.deepEqual(part.sites(), ["face", "top"]);
    assert.ok(Math.abs(part.weigh().mass - 24) <= 1e-6);
  });

  readPart(AutoMovieArchetypeBoard.part({ kind: "noticeBoard" }), (part) => {
    assert.deepEqual(part.sites(), ["face"]);
    assert.ok(Math.abs(part.weigh().mass - 8) <= 1e-6);
  });

  readPart(AutoMovieArchetypeClimbingHold.part(), (part) => {
    const { rise, depth, mass } = AutoMovieArchetypeClimbingHold.REFERENCE;
    assert.deepEqual(part.sites(), ["grip", "toe"]);
    part.stands("grip", [0, rise, depth], [0, 0, 1]);
    part.stands("toe", [0, rise, 0.5 * depth], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - mass) <= 1e-6);
  });

  readPart(AutoMovieArchetypeRopeStanchions.part({ sag: 0.2 }), (part) => {
    const { height, ropeDiameter, base, mass } = AutoMovieArchetypeRopeStanchions.REFERENCE;
    assert.deepEqual(part.sites(), ["leftEnd", "leftPost", "rightEnd", "rightPost", "rope"]);
    part.stands("rope", [0, height - 0.5 * ropeDiameter - 0.2, 0.5 * base], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - mass) <= 1e-6);
  });
});

test("articulates handhold straps, wall switches, gate valves and service cabinets", (): void => {
  readPart(AutoMovieArchetypeHandhold.part({ kind: "strap", strap: "625 mm, 125 g" }), (part) => {
    assert.deepEqual(part.sites(), ["rail", "strap"]);
    assert.ok(Math.abs(part.weigh().mass - 0.125) <= 1e-6);
    const rest = part.port("strap").at;
    const swung = part.port("strap", { swing: 30 }).at;
    assert.ok(swung[2] > rest[2] + 0.1, `strap swung to z=${swung[2]} from ${rest[2]}`);
    part.refuses({ swing: 90 }, { swing: -90 });
  });

  readPart(AutoMovieArchetypeSwitch.part({ kind: "button" }), (part) => {
    assert.deepEqual(part.sites(), ["press"]);
    part.shifts("press", { press: 0.002 }, [0, 0, -0.002]);
    part.refuses({ press: 0.003 }, { press: -0.001 });
  });

  readPart(AutoMovieArchetypeSwitch.part({ kind: "rocker" }), (part) => {
    assert.deepEqual(part.sites(), ["lower", "upper"]);
    const upRest = part.port("upper").at;
    const upPressed = part.port("upper", { press: 4 }).at;
    assert.ok(upPressed[2] < upRest[2], `rocker upper moved z=${upPressed[2]} vs ${upRest[2]}`);
    part.refuses({ press: 10 }, { press: -10 });
  });

  readPart(AutoMovieArchetypeValve.part({ model: "4in" }), (part) => {
    assert.deepEqual(part.sites(), ["wheel"]);
    assert.ok(Math.abs(part.weigh().mass - 65) <= 1e-6);
    // One full 360-degree turn lifts the geared gate by stemLead = 0.008 m.
    const lifted: number = part.follows("gate", "wheel", 360);
    assert.ok(Math.abs(lifted - 0.008) <= 1e-9, `gate lifted ${lifted}`);
    part.refuses({ wheel: -1 }, { wheel: 5000 });
  });

  readPart(AutoMovieArchetypeAtm.part(), (part) => {
    assert.ok(Math.abs(part.weigh().mass - 325) <= 1e-6);
    part.shifts("key5Face", { key5: 0.002 }, [0, -0.002, 0]);
    part.shifts("key1Face", { key5: 0.002 }, [0, 0, 0]);
    part.refuses({ key5: 0.003 }, { key5: -0.001 });
  });

  readPart(AutoMovieArchetypePayStation.part(), (part) => {
    assert.ok(Math.abs(part.weigh().mass - 75) <= 1e-6);
    part.shifts("keyOkFace", { keyOk: 0.002 }, [0, 0, -0.002]);
    part.shifts("keyCancelFace", { keyOk: 0.002 }, [0, 0, 0]);
    part.refuses({ keyOk: 0.003 }, { keyOk: -0.001 });
  });
});

test("stops either end of a rocker at the wall and honours a shallower tilt", (): void => {
  const rocker = {
    kind: "rocker",
    height: 1.2,
    size: 0.1,
    width: 0.045,
    faceDepth: 0.008,
    plateDepth: 0.025,
    margin: 0.016,
    mass: 0.12,
  } as const;
  // Each end is 50 mm from the pivot and 25 mm from the wall at rest.
  for (const [tilt, limit] of [[45, 30], [20, 20]] as const) {
    readPart(AutoMovieArchetypeSwitch.part({ ...rocker, tilt }), (part) => {
      part.stands("upper", [0, 1.225, 0.033], [0, 0, 1]);
      part.stands("lower", [0, 1.175, 0.033], [0, 0, 1]);
      assert.ok(Math.abs(part.weigh().mass - 0.12) <= 1e-9);
      const upper = part.port("upper", { press: limit - 0.001 }).at;
      const lower = part.port("lower", { press: 0.001 - limit }).at;
      assert.ok(upper[2] < 0.033);
      assert.ok(Math.abs(upper[2] - lower[2]) <= 1e-12);
      part.refuses({ press: limit + 0.001 }, { press: -limit - 0.001 });
    });
  }
});

test("places ATM slots at their stated distance on either side and presses each key independently", (): void => {
  const keypad = { ...AutoMovieArchetypeAtm.BUILD.keypad, height: 0.8, travel: 0.003 };
  const slots = {
    ...AutoMovieArchetypeAtm.BUILD.slots,
    cardReader: { ...AutoMovieArchetypeAtm.BUILD.slots.cardReader, fromKey: 0.25, y: 0.95 },
    cash: { ...AutoMovieArchetypeAtm.BUILD.slots.cash, fromKey: 0.2, y: 0.8 },
  };
  readPart(AutoMovieArchetypeAtm.part({
    sizes: "specimen", width: 0.85, height: 1.6, depth: 0.7, mass: 295,
    build: { keypad, slots },
  }), (part) => {
    part.stands("cardReader", [0.2, 0.95, 0.372], [0, 0, 1]);
    part.stands("cash", [-0.2, 0.8, 0.372], [0, 0, 1]);
    part.stands("side", [0.425, 0.8, 0], [1, 0, 0]);
    assert.ok(Math.abs(part.weigh().mass - 295) <= 1e-9);
    for (const { id } of keypad.keys) {
      part.shifts(`${id}Face`, { [id]: 0.003 }, [0, -0.003, 0]);
      part.shifts(id === "key5" ? "key1Face" : "key5Face", { [id]: 0.0015 }, [0, 0, 0]);
      part.refuses({ [id]: -0.0001 }, { [id]: 0.0031 });
    }
  });
});

test("refuses impossible mounted fixture dimensions", (): void => {
  refusePart(AutoMovieArchetypeClimbingHold.part({ rise: 0 }), /positive|rise/);
  refusePart(AutoMovieArchetypeSwitch.part({ kind: "button", faceDepth: 0.001, travel: 0.005 }), /plate|travel|faceDepth/);
  refusePart(AutoMovieArchetypeRopeStanchions.part({ height: 0.5, sag: 0.6 }), /ground|sag/);
  refusePart(AutoMovieArchetypeRopeStanchions.part({ length: 1.0, post: 0.08, gripLength: 1.2 }), /grip|posts/);
  refusePart(AutoMovieArchetypeValve.part({ spokes: 0 }), /spoke/);
});

test("honours custom rope stanchion dimensions, gripLength and colors", (): void => {
  const colors = { base: "#112233", post: "#445566", rope: "#991122" } as const;
  const fixture = openPartFixture({
    stanchions: AutoMovieArchetypeRopeStanchions.part({
      base: 0.42,
      height: 1.1,
      length: 2.1,
      plate: 0.04,
      post: 0.08,
      ropeDiameter: 0.044,
      sag: 0.18,
      gripLength: 0.24,
      mass: 24,
      colors,
    }),
  });
  try {
    assert.ok(Math.abs(fixture.weigh("stanchions").mass - 24) <= 1e-6);
    const ropeAt = fixture.port("stanchions", "rope").at;
    assert.ok(Math.abs(ropeAt[1] - (1.1 - 0.022 - 0.18)) <= 1e-6);
    assert.ok(Math.abs(ropeAt[2] - 0.21) <= 1e-6);
    const leftEnd = fixture.port("stanchions", "leftEnd").at;
    assert.ok(Math.abs(leftEnd[0] - (1.05 - 0.04)) <= 1e-6);
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "stanchions" },
        { type: "affordances" },
      ),
    );
    const rope = affordances.find(({ id }) => id === "rope")!;
    assert.ok(Math.abs(rope.width! - 0.24) <= 1e-6);
    const scene = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "stanchions" },
        { type: "scene" },
      ),
    );
    const hexes = new Set(scene.materials.map(({ baseColor }) => baseColor.hex));
    for (const hex of Object.values(colors)) assert.ok(hexes.has(hex), `missing color ${hex}`);
  } finally {
    fixture.close();
  }
});

test("honours custom valve models, specimen source, spoke count, size, mass and colors", (): void => {
  const colors = { body: "#223344", stem: "#556677", wheel: "#cc2211" } as const;
  const fixture = openPartFixture({
    valve6in: AutoMovieArchetypeValve.part({ model: "6in", spokes: 6 }),
    specimen: AutoMovieArchetypeValve.part({
      model: "4in",
      source: "specimen",
      bore: 0.08,
      height: 0.55,
      wheel: 0.24,
      spokes: 3,
      mass: 28,
      colors,
    }),
  });
  try {
    const scene6 = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "valve6in" },
        { type: "scene" },
      ),
    );
    const spokes6 = scene6.parts.filter(({ id }) => id.includes("spoke"));
    assert.equal(spokes6.length, 6);

    assert.ok(Math.abs(fixture.weigh("specimen").mass - 28) <= 1e-6);
    const sceneSpec = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "specimen" },
        { type: "scene" },
      ),
    );
    const spokes3 = sceneSpec.parts.filter(({ id }) => id.includes("spoke"));
    assert.equal(spokes3.length, 3);
    const hexes = new Set(sceneSpec.materials.map(({ baseColor }) => baseColor.hex));
    for (const hex of Object.values(colors)) assert.ok(hexes.has(hex), `missing color ${hex}`);
  } finally {
    fixture.close();
  }
});
