import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeAtm as Atm } from "./AutoMovieArchetypeAtm";
import { AutoMovieArchetypeBar as Bar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeBoard as Board } from "./AutoMovieArchetypeBoard";
import { AutoMovieArchetypeClimbingHold as ClimbingHold } from "./AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeHandhold as Handhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypePayStation as PayStation } from "./AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRopeStanchions as RopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSwitch as Switch } from "./AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeValve as Valve } from "./AutoMovieArchetypeValve";

test("preserves physical measures and distinct high-detail surfaces across mounted fixtures", (): void => {
  assertPartDualDetail({
    highBar: Bar.part({ kind: "high" }),
    grabBar: Bar.part({ kind: "grab", wall: "side" }),
    railBar: Bar.part({ kind: "rail" }),
    whiteboard: Board.part({ kind: "whiteboard" }),
    noticeBoard: Board.part({ kind: "noticeBoard" }),
    climbingHold: ClimbingHold.part(),
    poleHandhold: Handhold.part({ kind: "pole" }),
    strapHandhold: Handhold.part({ kind: "strap" }),
    rockerSwitch: Switch.part({ kind: "rocker" }),
    callButton: Switch.part({ kind: "button" }),
    valve4in: Valve.part({ model: "4in" }),
    atm: Atm.part(),
    payStation: PayStation.part(),
    ropeStanchions: RopeStanchions.part(),
    saggingRopeStanchions: RopeStanchions.part({ sag: 0.25 }),
  });
});

test("places bars, boards, climbing holds and rope stanchions at their authored landmarks", (): void => {
  readPart(Bar.part({ kind: "grab", wall: "rear", height: 0.9, diameter: 0.04 }), (part) => {
    assert.deepEqual(part.sites(), ["bar"]);
    part.stands("bar", [0, 0.88, 0], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 2.5) <= 1e-6);
  });

  readPart(Board.part({ kind: "blackboard", size: "4x8ft" }), (part) => {
    assert.deepEqual(part.sites(), ["face", "top"]);
    assert.ok(Math.abs(part.weigh().mass - 24) <= 1e-6);
  });

  readPart(Board.part({ kind: "noticeBoard" }), (part) => {
    assert.deepEqual(part.sites(), ["face"]);
    assert.ok(Math.abs(part.weigh().mass - 8) <= 1e-6);
  });

  readPart(ClimbingHold.part(), (part) => {
    const { rise, depth, mass } = ClimbingHold.REFERENCE;
    assert.deepEqual(part.sites(), ["grip", "toe"]);
    part.stands("grip", [0, rise, depth], [0, 0, 1]);
    part.stands("toe", [0, rise, 0.5 * depth], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - mass) <= 1e-6);
  });

  readPart(RopeStanchions.part({ sag: 0.2 }), (part) => {
    const { height, ropeDiameter, base, mass } = RopeStanchions.REFERENCE;
    assert.deepEqual(part.sites(), ["leftEnd", "leftPost", "rightEnd", "rightPost", "rope"]);
    part.stands("rope", [0, height - 0.5 * ropeDiameter - 0.2, 0.5 * base], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - mass) <= 1e-6);
  });
});

test("articulates handhold straps, wall switches, gate valves and service cabinets", (): void => {
  readPart(Handhold.part({ kind: "strap", strap: "625 mm, 125 g" }), (part) => {
    assert.deepEqual(part.sites(), ["rail", "strap"]);
    assert.ok(Math.abs(part.weigh().mass - 0.125) <= 1e-6);
    const rest = part.port("strap").at;
    const swung = part.port("strap", { swing: 30 }).at;
    assert.ok(swung[2] > rest[2] + 0.1, `strap swung to z=${swung[2]} from ${rest[2]}`);
    part.refuses({ swing: 90 }, { swing: -90 });
  });

  readPart(Switch.part({ kind: "button" }), (part) => {
    assert.deepEqual(part.sites(), ["press"]);
    part.shifts("press", { press: 0.002 }, [0, 0, -0.002]);
    part.refuses({ press: 0.003 }, { press: -0.001 });
  });

  readPart(Switch.part({ kind: "rocker" }), (part) => {
    assert.deepEqual(part.sites(), ["lower", "upper"]);
    const upRest = part.port("upper").at;
    const upPressed = part.port("upper", { press: 4 }).at;
    assert.ok(upPressed[2] < upRest[2], `rocker upper moved z=${upPressed[2]} vs ${upRest[2]}`);
    part.refuses({ press: 10 }, { press: -10 });
  });

  readPart(Valve.part({ model: "4in" }), (part) => {
    assert.deepEqual(part.sites(), ["wheel"]);
    assert.ok(Math.abs(part.weigh().mass - 65) <= 1e-6);
    // One full 360-degree turn lifts the geared gate by stemLead = 0.008 m.
    const lifted: number = part.follows("gate", "wheel", 360);
    assert.ok(Math.abs(lifted - 0.008) <= 1e-9, `gate lifted ${lifted}`);
    part.refuses({ wheel: -1 }, { wheel: 5000 });
  });

  readPart(Atm.part(), (part) => {
    assert.ok(Math.abs(part.weigh().mass - 325) <= 1e-6);
    part.shifts("key5Face", { key5: 0.002 }, [0, -0.002, 0]);
    part.shifts("key1Face", { key5: 0.002 }, [0, 0, 0]);
    part.refuses({ key5: 0.003 }, { key5: -0.001 });
  });

  readPart(PayStation.part(), (part) => {
    assert.ok(Math.abs(part.weigh().mass - 75) <= 1e-6);
    part.shifts("keyOkFace", { keyOk: 0.002 }, [0, 0, -0.002]);
    part.shifts("keyCancelFace", { keyOk: 0.002 }, [0, 0, 0]);
    part.refuses({ keyOk: 0.003 }, { keyOk: -0.001 });
  });
});

test("refuses impossible mounted fixture dimensions", (): void => {
  refusePart(ClimbingHold.part({ rise: 0 }), /positive|rise/);
  refusePart(Switch.part({ kind: "button", faceDepth: 0.001, travel: 0.005 }), /plate|travel|faceDepth/);
  refusePart(RopeStanchions.part({ height: 0.5, sag: 0.6 }), /ground|sag/);
});
