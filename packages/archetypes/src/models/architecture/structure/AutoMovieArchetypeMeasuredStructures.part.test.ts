import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypeAtm } from "./AutoMovieArchetypeAtm";
import { AutoMovieArchetypeBar } from "./AutoMovieArchetypeBar";
import { AutoMovieArchetypeBellFrame } from "./AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBoard } from "./AutoMovieArchetypeBoard";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeClimbingHold } from "./AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge } from "./AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeKerb } from "./AutoMovieArchetypeKerb";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";
import { AutoMovieArchetypeRoundabout } from "./AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";
import { AutoMovieArchetypeSwitch } from "./AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";

/** Check the physical weight and count the pieces carrying each finish. */
function finishes(part: IAutoMoviePartAssembly, kg: number | undefined, ...colors: string[]) {
  const fixture = openPartFixture({ structure: part });
  try {
    if (kg !== undefined) assertNear(fixture.weigh("structure").mass, kg, "structure mass");
    const seen = tallyPartColors(fixture, "structure");
    for (const color of colors) assert.ok(seen[color]! > 0, color);
    return seen;
  } finally {
    fixture.close();
  }
}

test("checks clapper clearance to both sides of the lip at the stated travel", () => {
  const bell = AutoMovieArchetypeBellFrame.part({
    width: 1.8, depth: 1.4, height: 3, roofRise: 0.45, postWidth: 0.16, eaves: 0.18,
    plinthHeight: 0.25, stepDepth: 0.4, mass: 200, bellTravel: 35, clapperTravel: 28,
    bell: { crown: 0.4, waist: 0.65, iron: 0.04, lip: 1.04 },
    colors: { canopy: "#555544", bell: "#961141", lip: "#bc8c46", iron: "#222288" },
  });
  finishes(bell, 200, "#555544", "#961141", "#bc8c46", "#222288");
  readPart(bell, (part) => {
    part.shifts("step", { bell: 35, clapper: -28 }, [0, 0, 0]);
    part.shifts("lip", { clapper: 28 }, [0, 0, 0]);
    part.refuses({ bell: -35.1 }, { bell: 35.1 }, { clapper: -28.1 }, { clapper: 28.1 });
  });
  const fixture = openPartFixture({ bell });
  try {
    const ref = { target: "part-model", id: "bell" } as const;
    const { parts } = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["gap"], sites: [] }));
    const joint = reader.joints.find(({ id }) => id.endsWith("clapper"));
    assert.ok(joint);
    assert.deepEqual(joint.axes[0]?.range, [-28, 28]);
    const ball = parts.filter(({ id }) => id.includes("clapper") && !id.includes("rod")).map(({ id }) => id);
    const rim = parts.filter(({ id }) => id.includes("bell-lip")).map(({ id }) => id);
    assert.ok(ball.length && rim.length);
    for (const clapper of [-28, 28]) {
      const { metres } = requireArchetypeFixture(reader.read({
        type: "gap", from: ball, to: rim, state: { [joint.id]: [clapper] },
      }));
      assert.ok(metres >= 0 && metres < 0.01, `clapper at ${clapper} degrees, gap ${metres} m`);
    }
  } finally {
    fixture.close();
  }
  refusePart(AutoMovieArchetypeBellFrame.part({ clapperLength: 0.4 }), /hangs down to the lip/);
});

test("distinguishes a post-supported bar from a wall-mounted rail", () => {
  const colors = { bar: "#442277", support: "#777755" };
  const bar = AutoMovieArchetypeBar.part({
    form: { name: "practice", held: "posts" }, source: "specimen", length: 1.6,
    height: 1.1, diameter: 0.04, post: 0.06, mass: 18, colors,
  });
  finishes(bar, 18, colors.bar, colors.support);
  readPart(bar, (part) => {
    part.stands("bar", [0, 1.08, 0]);
    part.spans([-0.83, 0, -0.03], [0.83, 1.1, 0.03]);
  });
  const rail = AutoMovieArchetypeBar.part({
    form: { name: "rail", held: "wall" }, source: "specimen", height: 0.9,
    length: 0.8, gap: 0.08, diameter: 0.04, mass: 6, colors,
  });
  finishes(rail, 6, colors.bar, colors.support);
  readPart(rail, (part) => {
    part.stands("bar", [0, 0.88, 0]);
    part.spans([-0.42, 0.86, -0.1], [0.42, 0.9, 0.02]);
  });
});

test("places a specimen board face above its tray", () => {
  const board = AutoMovieArchetypeBoard.part({
    source: "specimen", form: { name: "chalk", tray: true, color: "#175646" },
    width: 1.6, height: 0.9, depth: 0.025, mount: 0.8, tray: 0.12, trayHeight: 0.02,
    mass: 26, colors: { board: "#335064", tray: "#787851" },
  });
  finishes(board, 26, "#335064", "#787851");
  readPart(board, (part) => {
    part.stands("face", [0, 1.25, 0.025]);
    part.spans([-0.8, 0.79, 0], [0.8, 1.7, 0.12]);
  });
});

test("sets a climbing hold and crosstie on their measured edges", () => {
  const hold = AutoMovieArchetypeClimbingHold.part({ width: 0.2, rise: 0.08, depth: 0.09, mass: 1.1, color: "#772396" });
  finishes(hold, 1.1, "#772396");
  readPart(hold, (part) => {
    part.stands("grip", [0, 0.08, 0.09]);
    part.stands("toe", [0, 0.08, 0.045]);
  });
  const tie = AutoMovieArchetypeCrosstie.part({ length: 2.7, height: 0.15, width: 0.21, mass: 98, colors: { tie: "#463632" } });
  finishes(tie, 98, "#463632");
  readPart(tie, (part) => {
    part.stands("top", [0, 0.15, 0.105]);
    part.stands("edge", [0, 0.15, 0.21]);
    part.spans([-1.35, 0, 0], [1.35, 0.15, 0.21]);
  });
});

test("fits a specimen bollard, barrier and lamp with independent finishes", () => {
  const post = AutoMovieArchetypeBollard.part({
    source: "specimen", height: 1.18, diameter: 0.19, mass: 56, colors: { shaft: "#601818" },
  });
  finishes(post, 56, "#601818");
  readPart(post, (part) => {
    part.stands("post", [0, 0.59, 0]);
    part.spans([-0.095, 0, -0.095], [0.095, 1.18, 0.095]);
  });
  const barrier = AutoMovieArchetypeCrowdBarrier.part({
    height: 1.2, length: 2.2, tube: 0.04, foot: 0.7, mass: 21, colors: { frame: "#372752" },
  });
  finishes(barrier, 21, "#372752");
  readPart(barrier, (part) => part.stands("rail", [0, 1.18, 0.35]));
  const lamp = AutoMovieArchetypeLampPost.part({
    height: 4, base: 0.32, baseHeight: 0.4, diameter: 0.18, top: 0.12, head: 0.64,
    headHeight: 0.6, mass: 43, colors: { post: "#114419", luminaire: "#ffefc9" },
  });
  finishes(lamp, 43, "#114419", "#ffefc9");
  readPart(lamp, (part) => part.stands("light", [0, 4.3, 0]));
});

test("mounts a rectangular specimen sign above its post", () => {
  const sign = AutoMovieArchetypeSignPost.part({
    source: "specimen", head: 1, height: 2.2, blankThickness: 0.01, diameter: 0.08, mass: 15,
    outline: [{ x: -0.5, y: -0.3 }, { x: 0.5, y: -0.3 }, { x: 0.5, y: 0.3 }, { x: -0.5, y: 0.3 }],
    colors: { sign: "#482f12", post: "#313663" },
  });
  finishes(sign, 15, "#482f12", "#313663");
  readPart(sign, (part) => {
    part.stands("post", [0, 1.1, 0]);
    part.stands("face", [0, 2.5, 0.05]);
    part.spans([-0.5, 0, -0.04], [0.5, 2.8, 0.05]);
  });
});

test("measures a cone collar down from the tip, above its base", () => {
  const cone = AutoMovieArchetypeTrafficCone.part({
    source: "specimen", height: 0.9, base: 0.45, baseHeight: 0.06, foot: 0.36, tip: 0.07,
    wall: 0.008, mass: 5.4, collars: [{ below: 0.12, height: 0.15 }],
    colors: { base: "#161415", collar: "#dfdfdf", cone: "#ed4613" },
  });
  finishes(cone, 5.4, "#161415", "#dfdfdf", "#ed4613");
  const fixture = openPartFixture({ cone });
  try {
    const ref = { target: "part-model", id: "cone" } as const;
    const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
    const white = scene.materials.find(({ baseColor }) => baseColor.hex === "#dfdfdf");
    assert.ok(white);
    const ids = scene.parts.filter(({ material }) => material === white.id).map(({ id }) => id);
    assert.ok(ids.length);
    const reader = requireArchetypeFixture(fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }));
    const collar = archetypeExtent(reader, "y", ids);
    assertNear(collar.low, 0.63, "lower stripe edge");
    assertNear(collar.high, 0.78, "upper stripe edge");
    assertNear(fixture.port("cone", "top").at[1], 0.9, "cone tip");
  } finally {
    fixture.close();
  }
});

test("reaches each hydrant outlet at its own depth and limits the nut", () => {
  const hydrant = AutoMovieArchetypeFireHydrant.part({
    height: 0.92, diameter: 0.21, mass: 154, nut: 0.058, nutHeight: 0.06, nozzleHeight: 0.54,
    pumperBore: 0.11, pumperReach: 0.24, hoseBore: 0.07, hoseReach: 0.22, nutTurn: 540,
    colors: { body: "#7f2222", nut: "#244881" },
  });
  finishes(hydrant, 154, "#7f2222", "#244881");
  readPart(hydrant, (part) => {
    part.stands("nut", [0, 0.92, 0]);
    part.stands("pumper", [0, 0.54, 0.24]);
    part.stands("leftHoseMouth", [0.22, 0.54, 0]);
    part.stands("rightHoseMouth", [-0.22, 0.54, 0]);
    part.shifts("pumper", { nut: 540 }, [0, 0, 0]);
    part.refuses({ nut: 541 });
  });
});

test("recesses each pay station button and leaves its neighbours in place", () => {
  const pay = AutoMovieArchetypePayStation.part({
    sizes: "specimen", width: 0.52, height: 1.3, depth: 0.42, mass: 84,
    build: { spacer: 0.12, button: { radius: 0.013, proud: 0.005, travel: 0.003 } },
    colors: { cabinet: "#975452", display: "#374659", button: "#56aa2d" },
  });
  finishes(pay, 84, "#975452", "#374659", "#56aa2d");
  readPart(pay, (part) => {
    part.stands("front", [0, 0.65, 0.21]);
    part.stands("side", [0.26, 0.65, 0]);
    part.stands("keyPlusFace", [0.03, 1.598, 0.1945]);
    for (const key of ["keyPlus", "keyMinus", "keyOk", "keyCancel"]) {
      part.shifts(key + "Face", { [key]: 0.003 }, [0, 0, -0.003]);
      part.shifts(key === "keyOk" ? "keyCancelFace" : "keyOkFace", { [key]: 0.003 }, [0, 0, 0]);
      part.refuses({ [key]: 0.0031 }, { [key]: -0.001 });
    }
  });
});

test("keeps the button stroke inside its face and paints the ATM fittings", () => {
  const button = AutoMovieArchetypeSwitch.part({
    kind: "button", height: 0.99, size: 0.06, width: 0.06, mass: 0.18,
    margin: 0.012, faceDepth: 0.009, plateDepth: 0.01, travel: 0.007,
    colors: { plate: "#392745", face: "#293431" },
  });
  finishes(button, 0.18, "#392745", "#293431");
  readPart(button, (part) => {
    part.stands("press", [0, 0.99, 0.019]);
    part.shifts("press", { press: 0.007 }, [0, 0, -0.007]);
    part.refuses({ press: 0.0071 });
  });
  const atm = AutoMovieArchetypeAtm.part({ mass: 310, colors: { cabinet: "#416380", enter: "#82ab78" } });
  finishes(atm, 310, "#416380", "#82ab78");
});

test("beds the battered kerb under the ground and keeps the sandbag edge inside its width", () => {
  const kerb = AutoMovieArchetypeKerb.part({
    form: { name: "battered", bedded: true }, length: 1.2, height: 0.16, unitHeight: 0.28,
    depth: 0.2, batterWidth: 0.04, batterHeight: 0.11, mass: 92, color: "#767466",
  });
  finishes(kerb, 92, "#767466");
  readPart(kerb, (part) => {
    part.spans([-0.6, -0.12, 0], [0.6, 0.16, 0.2]);
    part.stands("edge", [0, 0.16, 0.16]);
  });
  const bag = AutoMovieArchetypeSandbag.part({ width: 0.36, edge: 0.03, height: 0.16, mass: 22, colors: { bag: "#aa8b43" } });
  finishes(bag, 22, "#aa8b43");
  readPart(bag, (part) => {
    part.stands("edge", [0, 0.16, 0.33]);
    part.stands("top", [0, 0.16, 0.18]);
  });
  refusePart(AutoMovieArchetypeSandbag.part({ height: 0.16, edge: 0.081 }), /edge|height/);
});

test("puts the drawbridge corners over their beams and carries them to the raised stop", () => {
  const bridge = AutoMovieArchetypeDrawbridge.part({
    length: 4.6, width: 2.2, beam: 0.2, beamDepth: 0.24, plank: 0.06, pin: 0.25, raise: 70,
    build: { planks: 13, joint: 0.006 }, colors: { beams: "#503724", pin: "#625947", planks: "#6a4518" },
  });
  const seen = finishes(bridge, undefined, "#503724", "#625947", "#6a4518");
  assert.equal(seen["#6a4518"], 13);
  readPart(bridge, (part) => {
    part.stands("top", [0, 0, 2.3]);
    part.stands("leftCorner", [1, 0, 4.6]);
    part.stands("rightCorner", [-1, 0, 4.6]);
    part.shifts("heel", { leaf: 70 }, [0, 0, 0]);
    const toe = part.port("toe", { leaf: 70 }).at;
    const angle = 70 * Math.PI / 180;
    assertNear(toe[1], 4.475 * Math.sin(angle) + 0.125 * (Math.cos(angle) - 1), "toe height");
    part.refuses({ leaf: -0.01 }, { leaf: 70.01 });
  });
});

test("mounts a hanging handhold below its rail with a limited swing", () => {
  const handle = AutoMovieArchetypeHandhold.part({
    kind: "strap", sizes: "specimen", height: 2.15, diameter: 0.045, length: 0.37, run: 1.2,
    tape: 0.024, mass: 4, build: { loop: 0.13, opening: 0.14, swing: 33 },
    colors: { rail: "#652347", strap: "#369643" },
  });
  finishes(handle, 4, "#652347", "#369643");
  readPart(handle, (part) => {
    part.stands("strap", [0, 1.78, 0]);
    part.stands("rail", [0, 2.15, 0]);
    part.shifts("rail", { swing: 33 }, [0, 0, 0]);
    part.refuses({ swing: 33.1 }, { swing: -33.1 });
  });
});

test("holds both swing chains at the measured seat sides and refuses either excess angle", () => {
  const swing = AutoMovieArchetypeSwing.part({
    pivot: 2.8, clearance: 0.45, seatWidth: 0.6, seatDepth: 0.3, thickness: 0.045,
    chainDiameter: 0.012, grip: 0.65, gripLength: 0.24, sideAllowance: 0.4,
    postDiameter: 0.12, beamDiameter: 0.14, mass: 130, seatMass: 9,
    colors: { frame: "#221144", seat: "#512437", chain: "#729841" },
  });
  finishes(swing, 130, "#221144", "#512437", "#729841");
  readPart(swing, (part) => {
    part.stands("leftChain", [0.3, 1.1, 0]);
    part.stands("rightChain", [-0.3, 1.1, 0]);
    part.stands("seat", [0, 0.45, 0.15]);
    for (const angle of [-90, 90])
      assertNear(part.port("leftChain", { swing: angle }).at[1], 2.8, "horizontal chain");
    part.refuses({ swing: -90.01 }, { swing: 90.01 });
  });
});

test("seats roundabout grips at their stated height above the disc", () => {
  const roundabout = AutoMovieArchetypeRoundabout.part({
    radius: 1.25, inboard: 0.18, height: 0.28, deck: 0.08, bars: 6, barHeight: 0.75,
    barDiameter: 0.044, gripLength: 0.26, mass: 340, discMass: 250,
    colors: { spindle: "#3f2827", platform: "#aa4628", bar: "#7d371a" },
  });
  const seen = finishes(roundabout, 340, "#3f2827", "#aa4628", "#7d371a");
  assert.equal(seen["#7d371a"], 6);
  readPart(roundabout, (part) => {
    part.stands("bar0", [0, 0.9, 1.07]);
    part.stands("bar3", [0, 0.9, -1.07]);
    part.shifts("bar0", { disc: 180 }, [0, 0, -2.14]);
  });
});
