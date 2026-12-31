import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { roundedBox } from "../../../internal/detail-forms/roundedBox";
import { turnedForm } from "../../../internal/detail-forms/turnedForm";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeControl } from "./AutoMovieArchetypeControl";
import { AutoMovieArchetypeKitchenSink } from "./AutoMovieArchetypeKitchenSink";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";
import { AutoMovieArchetypeMirror } from "./AutoMovieArchetypeMirror";
import { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";
import { AutoMovieArchetypeRange } from "./AutoMovieArchetypeRange";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";
import { AutoMovieArchetypeRobotArm } from "./AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeTap } from "./AutoMovieArchetypeTap";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

type Drawings = Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
const turned = turnedForm([[0.65, 0], [1, 0.1], [1, 0.9], [0.65, 1]]);

/** Change one drawing and compare its finished mesh with the ordinary high-detail piece. */
function finished(
  key: string,
  kg: number,
  build: (drawings: Drawings) => IAutoMoviePartAssembly,
  drawing = roundedBox(0.27),
): IAutoMoviePartAssembly {
  const custom = build({ [key]: drawing });
  const fixture = openPartFixture({
    ordinary: { part: build({}), detail: "high" },
    custom: { part: custom, detail: "high" },
  });
  try {
    const mesh = (id: string) => {
      const appearance = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const parts = appearance.parts.filter((part) => part.id.includes(key));
      assert.ok(parts.length, key);
      return parts.map((part) => part.geometry);
    };
    assert.notDeepEqual(mesh("custom"), mesh("ordinary"), key);
    assertNear(fixture.weigh("custom").mass, kg, key);
    assert.deepEqual(fixture.weigh("ordinary"), fixture.weigh("custom"));
    assert.deepEqual(fixture.sites("ordinary"), fixture.sites("custom"));
  } finally {
    fixture.close();
  }
  return custom;
}

test("fits a custom doorbell cap inside the collar throughout the button stroke", () => {
  const bell = finished("body-plate", 0.16, (drawings) => AutoMovieArchetypeAccessHardware.part({
    kind: "doorbell", plateWidth: 0.08, plateHeight: 0.12, plateDepth: 0.02, mass: 0.16,
    buttonDiameter: 0.024, buttonDepth: 0.01, travel: 0.003,
    build: { collarOuter: 1.5, collarInner: 1.2, collarHeight: 0.6 }, drawings,
  }));
  readPart(bell, (part) => {
    part.spans([-0.04, -0.06, 0], [0.04, 0.06, 0.03]);
    part.stands("buttonFace", [0, 0, 0.03]);
    part.shifts("buttonFace", { button: 0.003 }, [0, 0, -0.003]);
    part.refuses({ button: 0.0031 });
  });
  const fixture = openPartFixture({ bell });
  try {
    const ref = { target: "part-model", id: "bell" } as const;
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, {
      tables: ["extent", "gap"], sites: [],
    }));
    const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const collar = parts.filter(({ id }) => id.includes("collar")).map(({ id }) => id);
    const cap = parts.filter(({ id }) => id.includes("cap")).map(({ id }) => id);
    const joint = reader.joints.find(({ id }) => id.endsWith("button"));
    assert.ok(collar.length && cap.length && joint);
    assertNear(archetypeExtent(reader, "x", collar).size, 0.036, "collar diameter");
    assertNear(archetypeExtent(reader, "z", collar).high, 0.026, "collar front");
    for (const travel of [0, 0.003]) {
      const { metres } = requireArchetypeFixture(reader.read({
        type: "gap", from: cap, to: collar, state: { [joint.id]: [travel] },
      }));
      // The polygonal wall stays within 0.1 mm of the nominal 2.4 mm radial clearance.
      assert.ok(Math.abs(metres - 0.0024) < 0.0001, `cap clearance ${metres}`);
    }
  } finally {
    fixture.close();
  }
});

test("sizes the bathtub well independently of the outside and finishes its floor", () => {
  const bath = finished("body-floor", 82, (drawings) => AutoMovieArchetypeBathtub.part({
    length: 1.8, width: 0.9, rim: 0.52, wellDepth: 0.36, wellLength: 1.4, wellWidth: 0.6,
    mass: 82, drawings,
  }));
  readPart(bath, (part) => {
    part.spans([-0.9, 0, 0], [0.9, 0.52, 0.9]);
    part.stands("top", [0, 0.52, 0.825]);
    part.stands("bottom", [0, 0.16, 0.45]);
    part.stands("backrest", [-0.7, 0.34, 0.45]);
  });
});

test("locates the two taps of a tall beer tower and limits their independent pulls", () => {
  const tower = finished("body-column", 8, (drawings) => AutoMovieArchetypeBeerTap.part({
    height: 0.55, spacing: 0.18, headDiameter: 0.1, headWidth: 0.36, faucetOut: 0.08,
    faucetDrop: 0.06, studRise: 0.13, pull: 32, mass: 8, drawings,
  }), turned);
  readPart(tower, (part) => {
    part.stands("leftMouth", [0.09, 0.44, 0.13]);
    part.stands("rightTap", [-0.09, 0.57, 0.13]);
    part.shifts("leftTap", { rightPull: 32 }, [0, 0, 0]);
    part.refuses({ leftPull: 32.1 }, { rightPull: 32.1 });
  });
});

test("locates a mixer on two different decks behind the measured bowl", () => {
  const stated = {
    width: 0.8, depth: 0.6, basinDepth: 0.2, bowlDepth: 0.4, bowlWidth: 0.5, rim: 0.9,
    tapHeight: 0.19, tapReach: 0.16, tapOutlet: 0.1, leverLift: 34, leverTurn: 55,
  };
  const basin = finished("body-floor", 22, (drawings) =>
    AutoMovieArchetypeWashbasin.part({ ...stated, mass: 22, drawings }));
  const sink = finished("body-floor", 51, (drawings) =>
    AutoMovieArchetypeKitchenSink.part({ ...stated, mass: 51, drawings }));
  for (const [part, centre] of [[basin, 0.3], [sink, 0]] as const)
    readPart(part, (fixture) => {
      fixture.stands("bowl", [0, 0.9, centre]);
      fixture.stands("edge", [0, 0.9, centre + 0.3]);
      fixture.stands("mouth", [0, 1, centre - 0.09]);
      fixture.shifts("mouth", { tap: -55, lift: 34 }, [0, 0, 0]);
      fixture.refuses({ tap: 55.1 }, { lift: 34.1 });
    });
});

test("raises the custom tap lever from the rear of the body without moving its spout", () => {
  const tap = finished("lift-lever", 2, (drawings) => AutoMovieArchetypeTap.part({
    height: 0.18, diameter: 0.06, outlet: 0.12, reach: 0.16, spoutDiameter: 0.03,
    leverWidth: 0.025, leverHeight: 0.02, leverDepth: 0.12, turn: 100, lift: 30, mass: 2, drawings,
  }));
  readPart(tap, (part) => {
    part.stands("leverGrip", [0, 0.2, 0.06]);
    part.stands("mouth", [0, 0.12, 0.16]);
    part.shifts("leverGrip", { lever: 90 }, [0.06, 0, -0.06]);
    part.shifts("mouth", { lever: 100, lift: 30 }, [0, 0, 0]);
    part.refuses({ lever: 100.1 }, { lift: 30.1 });
  });
});

test("sets the flush handle from the tank edge and limits both seat hinges", () => {
  const toilet = finished("body-tank", 44, (drawings) => AutoMovieArchetypeToilet.part({
    width: 0.4, length: 0.8, seatDepth: 0.45, seat: 0.48, wallGap: 0.04, tankWidth: 0.5,
    tankDepth: 0.19, tankTop: 0.88, open: 82, flush: {
      aside: 0.06, below: 0.09, stand: 0.04, length: 0.1, thick: 0.012, turn: 36,
    }, mass: 44, drawings,
  }));
  readPart(toilet, (part) => {
    part.stands("seat", [0, 0.48, 0.8]);
    part.stands("flushGrip", [-0.14, 0.79, 0.27]);
    part.shifts("flushGrip", { ring: 82, lid: 82 }, [0, 0, 0]);
    part.refuses({ flush: 36.01 }, { lid: 82.1 }, { ring: 82.1 });
  });
});

test("sets separate lever and dial travels and fits a short bar on the dial head", () => {
  const lever = finished("shaft-arm", 0.4, (drawings) => AutoMovieArchetypeControl.part({
    kind: "lever", length: 0.16, height: 1, bore: 0.04, hub: 0.045, arm: 0.016, knob: 0.035,
    rise: 30, turn: 65, reverse: 20, mass: 0.4, drawings,
  }), turned);
  readPart(lever, (part) => {
    part.stands("knob", [0, 1 + 0.08 * Math.sqrt(3), 0.1]);
    part.refuses({ shaft: 65.1 }, { shaft: -20.1 });
  });
  const dial = finished("dial-bar", 0.2, (drawings) => AutoMovieArchetypeControl.part({
    kind: "dial", height: 0.9, head: 0.06, proud: 0.03, turn: 80, reverse: 35, mass: 0.2,
    build: { bezel: 0.4, barLength: 0.7, barWidth: 0.2 }, drawings,
  }));
  readPart(dial, (part) => {
    part.stands("dialFace", [0, 0.9, 0.03]);
    part.shifts("dialFace", { dial: -35 }, [0, 0, 0]);
    part.shifts("dialFace", { dial: 80 }, [0, 0, 0]);
    part.refuses({ dial: -35.1 }, { dial: 80.1 });
  });
  const fixture = openPartFixture({ dial });
  try {
    const ref = { target: "part-model", id: "dial" } as const;
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const bar = parts.find(({ id }) => id.includes("dial-bar"));
    assert.ok(bar);
    assertNear(archetypeExtent(reader, "x", [bar.id]).size, 0.012, "bar width");
    assertNear(archetypeExtent(reader, "y", [bar.id]).size, 0.042, "bar length");
    assertNear(archetypeExtent(reader, "z", [bar.id]).size, 0.018, "bar relief");
  } finally {
    fixture.close();
  }
});

test("places the oven on its plinth and limits the door independently of the rack", () => {
  const range = finished("body-base", 74, (drawings) => AutoMovieArchetypeRange.part({
    height: 0.94, width: 0.72, depth: 0.7, mass: 74,
    build: { wall: 0.04, plinth: 0.08, door: 0.06, swing: 82 }, drawings,
  }));
  readPart(range, (part) => {
    part.stands("top", [0, 0.94, 0.32]);
    part.stands("oven", [0, 0.12, 0.34]);
    part.shifts("rack", { ovenDoor: 82 }, [0, 0, 0]);
    part.refuses({ ovenDoor: 82.1 });
  });
});

test("locates a microwave cavity and keys behind a custom door", () => {
  const microwave = finished("body-roof", 23, (drawings) => AutoMovieArchetypeMicrowave.part({
    height: 0.32, width: 0.54, depth: 0.42, mass: 23, cavityHeight: 0.2,
    cavityWidth: 0.34, cavityDepth: 0.3, build: { floor: 0.052, swing: 84 }, drawings,
  }));
  readPart(microwave, (part) => {
    part.stands("top", [0, 0.32, 0.21]);
    assertNear(part.port("inside").at[1], 0.052, "cavity floor");
    part.shifts("inside", { door: 84 }, [0, 0, 0]);
    part.refuses({ door: 84.1 });
  });
});

test("allocates the freezer share before spacing the refrigerator shelves", () => {
  const fridge = finished("body-divider", 84, (drawings) => AutoMovieArchetypeRefrigerator.part({
    height: 2, width: 0.72, depth: 0.76, mass: 84, pullHeight: 1.15,
    build: { freezer: 0.25, shelves: 3, swing: 104, wall: 0.04, door: 0.05, glass: 0.008 }, drawings,
  }));
  readPart(fridge, (part) => {
    part.spans([-0.36, 0, 0], [0.36, 2, 0.76]);
    assert.equal(part.sites().filter((id) => id.startsWith("shelf")).length, 3);
    assertNear(part.port("shelf1").at[1], 0.55 + 1.41 / 4, "first shelf");
    assertNear(part.port("fridgeGrip").at[1], 1.15, "pull");
    part.refuses({ fridgeDoor: 104.1 }, { freezerDoor: 104.1 });
  });
});

test("carries the gripper on an extended arm and stops at the stated waist angle", () => {
  const arm = finished("roll-gripper", 95, (drawings) => AutoMovieArchetypeRobotArm.part({
    shoulderHeight: 0.5, upperArm: 0.7, forearm: 0.6, hand: 0.22, fingerLength: 0.09,
    handDiameter: 0.09, gripperHeight: 0.036, forearmDiameter: 0.085,
    wristLength: 0.07, waistTurn: 145, mass: 95, drawings,
  }));
  readPart(arm, (part) => {
    part.stands("grip", [0, 0.89, 0.6], [0, -1, 0]);
    part.shifts("grip", { waist: 90 }, [0.6, 0, -0.6]);
    part.refuses({ waist: 145.1 }, { waist: -145.1 });
  });
});

test("sets a cheval panel between posts and turns it about an off-centre pin", () => {
  const mirror = finished("tilt-board", 16, (drawings) => AutoMovieArchetypeMirror.part({
    kind: "cheval", width: 0.68, height: 1.8, depth: 0.6, post: 0.05, foot: 0.06, panel: 0.04,
    pivot: 0.83, tilt: 30, mass: 16, build: { play: 0.01, pin: 0.3, rail: 0.4 }, drawings,
  }));
  readPart(mirror, (part) => {
    part.spans([-0.34, 0, -0.3], [0.34, 1.8, 0.3]);
    part.stands("face", [0, 0.93, 0.02]);
    const cos = Math.sqrt(3) / 2;
    part.shifts("face", { tilt: 30 }, [0, 0.1 * (cos - 1) - 0.01, 0.05 + 0.02 * (cos - 1)]);
    part.refuses({ tilt: 30.1 }, { tilt: -30.1 });
  });
});

test("mounts a separately finished steel mixer on the stated deck inset", () => {
  const mixer = finished("body-body", 3, (drawings) => AutoMovieArchetypeMixer.compose({
    bodyHeight: 0.22, bodyDiameter: 0.06, outletHeight: 0.14, spoutReach: 0.16,
    spoutDiameter: 0.026, leverWidth: 0.04, leverHeight: 0.02, leverDepth: 0.12,
    leverTurn: 60, leverLift: 32, material: "steel", mass: 3, bodyDrawing: drawings["body-body"],
  }), turned);
  readPart(mixer, (part) => {
    part.stands("mouth", [0, 0.14, 0.16]);
    part.stands("grip", [0, 0.24, 0.06]);
    part.shifts("mouth", { tap: -60, lift: 32 }, [0, 0, 0]);
    part.refuses({ tap: 60.1 }, { tap: -60.1 }, { lift: 32.1 });
  });
  const deck = AutoMovieArchetypeMixer.deck({
    mixer, width: 0.86, depth: 0.54, thickness: 0.06, mixerInset: 0.08,
    material: "wood", slabDrawing: roundedBox(0.2),
  });
  readPart(deck, (part) => {
    // An unmounted deck is centred on its slab. The mounting port lies under it.
    part.spans([-0.43, -0.03, -0.27], [0.43, 0.27, 0.27]);
    part.stands("base", [0, -0.03, 0]);
    part.stands("mouth", [0, 0.17, -0.03]);
    assertNear(part.port("mouth").at[1] - part.port("base").at[1], 0.2, "mounted outlet");
    part.shifts("mouth", { tap: 60, lift: 32 }, [0, 0, 0]);
  });
});

test("changes the display, tray count and key stroke of a measured vending machine", () => {
  const { trays, keypad, display } = AutoMovieArchetypeVendingMachine.BUILD;
  const machine = finished("body-tray1", 335, (drawings) => AutoMovieArchetypeVendingMachine.part({
    width: 1.2, height: 1.95, depth: 0.9, mass: 335, drawings,
    build: {
      trays: { ...trays, count: 4 }, controls: 0.28,
      keypad: { ...keypad, rows: 3, columns: 3, travel: 0.002 },
      display: { ...display, y: 1.48, recess: 0.008 },
    },
  }));
  readPart(machine, (part) => {
    part.stands("face", [0.46, 1.48, 0.442]);
    part.stands("side", [0.6, 0.975, 0]);
    assert.equal(part.sites().filter((name) => /^tray\d+$/.test(name)).length, 4);
    assert.equal(part.sites().filter((name) => /^key\d+Face$/.test(name)).length, 9);
    part.shifts("key9Face", { key9: 0.002 }, [0, 0, -0.002]);
    part.refuses({ key9: 0.0021 });
  });
});
