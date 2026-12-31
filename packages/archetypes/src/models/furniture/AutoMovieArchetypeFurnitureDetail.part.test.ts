import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnExtent } from "../../internal/test/archetypes/assertDrawnExtent";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";
import { AutoMovieArchetypeBookcase } from "./AutoMovieArchetypeBookcase";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeConsole } from "./AutoMovieArchetypeConsole";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";
import { AutoMovieArchetypeFloorCushion } from "./AutoMovieArchetypeFloorCushion";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHighChair } from "./AutoMovieArchetypeHighChair";
import { AutoMovieArchetypeHingedCabinet } from "./AutoMovieArchetypeHingedCabinet";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeLectern } from "./AutoMovieArchetypeLectern";
import { AutoMovieArchetypeLoad } from "./AutoMovieArchetypeLoad";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";
import { AutoMovieArchetypeSafe } from "./AutoMovieArchetypeSafe";
import { AutoMovieArchetypeSeat } from "./AutoMovieArchetypeSeat";
import { AutoMovieArchetypeShowcase } from "./AutoMovieArchetypeShowcase";
import { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";
import { AutoMovieArchetypeTable } from "./AutoMovieArchetypeTable";

test("preserves physical invariants and draws richer high detail across seating, beds and tables", (): void => {
  for (const [label, part] of [
    ["BunkBed", AutoMovieArchetypeBunkBed.part()],
    ["Console", AutoMovieArchetypeConsole.part()],
    ["Crib", AutoMovieArchetypeCrib.part()],
    ["FloorCushion", AutoMovieArchetypeFloorCushion.part()],
    ["Gurney", AutoMovieArchetypeGurney.part()],
    ["HighChair", AutoMovieArchetypeHighChair.part()],
    ["HospitalBed", AutoMovieArchetypeHospitalBed.part()],
    ["Lectern", AutoMovieArchetypeLectern.part()],
    ["Mattress", AutoMovieArchetypeMattress.part()],
    ["PlatformBed", AutoMovieArchetypePlatformBed.part()],
    ["Seat", AutoMovieArchetypeSeat.part()],
    ["Table", AutoMovieArchetypeTable.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

test("preserves physical invariants and draws richer high detail across storage, barrels and checkout", (): void => {
  for (const [label, part] of [
    ["Barrel", AutoMovieArchetypeBarrel.part()],
    ["Bookcase", AutoMovieArchetypeBookcase.part()],
    ["DrawerUnit", AutoMovieArchetypeDrawerUnit.part()],
    ["GarmentStorage", AutoMovieArchetypeGarmentStorage.part()],
    ["HingedCabinet", AutoMovieArchetypeHingedCabinet.part()],
    ["Load", AutoMovieArchetypeLoad.part()],
    ["RetailCheckout", AutoMovieArchetypeRetailCheckout.part()],
    ["Safe", AutoMovieArchetypeSafe.part()],
    ["Showcase", AutoMovieArchetypeShowcase.part()],
    ["Storage", AutoMovieArchetypeStorage.part()],
  ] as const) {
    assertPartDetail(part, { label });
  }
});

const bevel = {
  type: "finish",
  bodies: [{ form: { type: "block", unit: "shortest", edge: 0.125, cut: true } }],
} as const;

const turned = {
  type: "finish",
  unit: "x",
  bodies: [{
    form: {
      type: "turned", axis: "y",
      meridian: [[0.9, 0], [1, 0.05], [1, 0.95], [0.9, 1]],
    },
  }],
} as const;

/** Verify which leaf took the drawing, then read the assembled object's physical and visual products. */
function checkFinish(
  part: IAutoMoviePartAssembly,
  solid: string,
  drawing: NonNullable<IAutoMoviePartLeaf["drawing"]>,
  mass: number,
  places: Readonly<Record<string, readonly [number, number, number]>>,
): IAutoMoviePartLeaf {
  const drawn = part.uses.drawn?.part;
  const member = drawn?.type === "assembly" ? drawn : part;
  const leaf = member.uses[solid]?.part;
  assert.ok(leaf?.type === "leaf", solid);
  assert.deepEqual(leaf.drawing, drawing, solid);
  const fixture = openPartFixture({ low: { part, detail: "low" }, high: { part, detail: "high" } });
  try {
    assertDrawnExtent(fixture, "low", "high", solid);
    assert.deepEqual(fixture.sites("high"), fixture.sites("low"));
    assert.deepEqual(fixture.weigh("high"), fixture.weigh("low"));
    assert.ok(Math.abs(fixture.weigh("low").mass - mass) <= 1e-9, solid);
    for (const [name, position] of Object.entries(places)) {
      assertTriple(fixture.port("low", name).at, position, name);
      assertTriple(fixture.port("high", name).at, position, name);
    }
    return leaf;
  } finally {
    fixture.close();
  }
}

test("a loaded drum keeps its contents material and mass under a turned lid", () => {
  const part = AutoMovieArchetypeBarrel.part({
    diameter: 0.56, height: 0.8, wall: 0.003, mass: 18,
    contents: { mass: 22, material: "pine", depth: 0.3 },
    drawings: { "body-upperHead": turned },
  });
  const contents = part.uses["body-contents"]!.part;
  assert.ok(contents.type === "leaf");
  assert.equal(contents.element.material, "pine");
  assert.deepEqual(contents.element.weight, { type: "measured", kg: 22 });
  checkFinish(part, "body-upperHead", turned, 40, { top: [0, 0.8, 0] });
});

test("the console top covers the stated reach behind its front edge", () => {
  checkFinish(AutoMovieArchetypeConsole.part({
    width: 1.3, height: 0.81, depth: 0.9, reach: 0.5,
    slab: 0.038, panel: 0.024, sheet: 0.003, mass: 49,
    drawings: { "body-surface": bevel },
  }), "body-surface", bevel, 49, { top: [0, 0.81, 0.65], edge: [0, 0.81, 0.9] });
});

test("the upper bunk lies one gap above the lower mattress", () => {
  checkFinish(AutoMovieArchetypeBunkBed.part({
    width: 0.95, length: 2, overallWidth: 1.09, overallLength: 2.14,
    height: 1.85, clearance: 0.4, gap: 0.95, thickness: 0.12, mass: 82,
    build: { base: 0.045 }, drawings: { "body-baseUpper": bevel },
  }), "body-baseUpper", bevel, 82, { top: [0, 0.52, 0], upperTop: [0, 1.47, 0] });
});

test("a crib sets its sleeping surface from the rail drop and mattress thickness", () => {
  checkFinish(AutoMovieArchetypeCrib.part({
    width: 0.7, length: 1.35, height: 1.1, rail: 0.52, thickness: 0.09,
    mass: 23, build: { deck: 0.028 }, drawings: { "body-support": bevel },
  }), "body-support", bevel, 23, { top: [0, 0.67, 0] });
});

test("a wide zabuton places the pinch and front seat edge on its stated cover", () => {
  checkFinish(AutoMovieArchetypeFloorCushion.part({
    width: 0.6, length: 0.72, thickness: 0.09, mass: 1.4,
    build: { pinch: 0.45 }, drawings: { "body-cushion": bevel },
  }), "body-cushion", bevel, 1.4, { seat: [0, 0.09, 0.18], edgeGrip: [0.27, 0.045, 0] });
});

test("the garment rail spans two posts and its axis ends below the post tops", () => {
  checkFinish(AutoMovieArchetypeGarmentStorage.part({
    kind: "garmentRack", width: 1.35, height: 1.8, depth: 0.5,
    postDiameter: 0.04, railDiameter: 0.028, lowerRailHeight: 0.2, mass: 7,
    drawings: { "body-rail": turned },
  }), "body-rail", turned, 7, { rail: [0, 1.78, 0], leftPost: [0.655, 0.9, 0] });
});

test("the gurney deck carries a mattress as wide as its stated litter", () => {
  checkFinish(AutoMovieArchetypeGurney.part({
    width: 0.68, length: 1.95, overallWidth: 0.9, overallLength: 2.12,
    litter: 0.72, thickness: 0.09, mass: 98, build: { deck: 0.05 },
    drawings: { "lift-base": bevel },
  }), "lift-base", bevel, 98, { leftSide: [0.34, 0.81, 0] });
});

test("the hospital bed keeps its frame below the stated litter height", () => {
  checkFinish(AutoMovieArchetypeHospitalBed.part({
    width: 0.96, length: 2.04, overallWidth: 1.16, overallLength: 2.28,
    litter: 0.65, thickness: 0.12, mass: 148, build: { panel: 0.025, deck: 0.06 },
    drawings: { "lift-frame": bevel },
  }), "lift-frame", bevel, 148, { rightSide: [-0.48, 0.77, 0] });
});

test("tray room and thickness place a high chair tray in front of its seat", () => {
  checkFinish(AutoMovieArchetypeHighChair.part({
    width: 0.56, depth: 0.62, leg: 0.024, seatDepth: 0.3,
    seatHeight: 0.6, sideHeight: 0.15, tray: true, trayWidth: 0.41,
    trayDepth: 0.22, trayRoom: 0.32, trayThickness: 0.025, mass: 6.2,
    drawings: { "body-tray": bevel },
  }), "body-tray", bevel, 6.2, { top: [0, 0.775, 0.28], seat: [0, 0.6, 0.15] });
});

test("a loaded crate hangs by the top edges of its cutouts", () => {
  checkFinish(AutoMovieArchetypeLoad.part({
    length: 0.6, height: 0.34, depth: 0.4, mass: 4, load: 11,
    build: { wall: 0.02, hole: { width: 0.12, height: 0.04, drop: 0.05 } },
    drawings: { "body-bottom": bevel },
  }), "body-bottom", bevel, 15, { leftGrip: [0.29, 0.29, 0], top: [0, 0.34, 0] });
});

test("a mattress and a platform use their own widths and sleeping heights", () => {
  checkFinish(AutoMovieArchetypeMattress.part({
    width: 1.4, length: 2.05, thickness: 0.24, mass: 23,
    drawings: { "body-mattress": bevel },
  }), "body-mattress", bevel, 23, { leftSide: [0.7, 0.24, 0] });
  checkFinish(AutoMovieArchetypePlatformBed.part({
    width: 1.3, length: 2.04, thickness: 0.22, height: 0.58, footHeight: 0.14,
    mass: 58, build: { sideBoard: 0.04, gripInset: 0.1 }, drawings: { "body-base": bevel },
  }), "body-base", bevel, 58, { leftSide: [0.65, 0.58, 0], frontLeftGrip: [0.63, 0.16, 0.92] });
});

test("the safe places its dial over the spindle on the free edge", () => {
  checkFinish(AutoMovieArchetypeSafe.part({
    width: 0.68, height: 0.92, depth: 0.58, wall: 0.05, clearHeight: 0.72,
    clearWidth: 0.5, door: 0.09, handleDiameter: 0.025, handleLength: 0.2,
    handleClearance: 0.04, handleInset: 0.08, handleHeight: 0.4, handleTurn: 50,
    swing: 95, dialDepth: 0.03, dialDiameter: 0.08, dialHeight: 0.63,
    build: { release: 0.75 }, mass: 280, drawings: { "door-leaf": bevel },
  }), "door-leaf", bevel, 280, { dialFace: [0.17, 0.63, 0.61], inside: [0, 0.05, 0.27] });
});

test("the showcase door slots occupy separate tracks behind its shelf", () => {
  checkFinish(AutoMovieArchetypeShowcase.part({
    length: 1.2, height: 1.1, depth: 0.5, base: 0.2, post: 0.035, glass: 0.01,
    slotHeight: 0.12, slotWidth: 0.025, slotInset: 0.05, overlap: 0.04,
    trackGap: 0.005, shelfDepth: 0.34, shelves: 1, mass: 74,
    drawings: { "body-base": bevel },
  }), "body-base", bevel, 74, {
    shelf1: [0, 0.65, 0.07], leftPull: [0.5025, 0.645, -0.245], rightPull: [-0.5025, 0.645, -0.23],
  });
});

test("the grip moves from a dining table's side to an altar's front edge", () => {
  const top = {
    length: 1.8, height: 0.8, depth: 0.9, top: 0.04,
    gripInset: 0.05, gripOffset: 0.08, perchDepth: 0.28,
    mass: 54, drawings: { "body-top": bevel },
  };
  checkFinish(AutoMovieArchetypeTable.part({ ...top, leg: 0.06, legInset: 0.1 }),
    "body-top", bevel, 54, { frontLeftGrip: [0.85, 0.78, 0.27] });
  checkFinish(AutoMovieArchetypeTable.part({
    ...top, kind: "altar", panel: 0.02, pedestalDepth: 0.62,
    pedestalWidth: 0.3, pedestalInset: 0.2, knee: 0.24,
  }), "body-top", bevel, 54, { frontLeftGrip: [0.82, 0.78, 0.4] });
});

test("named storage presets carry the drawing on the common case floor", () => {
  const size = {
    width: 0.86, height: 1.25, depth: 0.55, panel: 0.02, mass: 42,
    drawings: { "body-bottom": bevel },
  };
  const places = { top: [0, 1.25, 0], push: [0.43, 0.625, 0] } as const;
  checkFinish(AutoMovieArchetypeBookcase.part({ ...size, plinth: 0.08, shelves: 3 }), "body-bottom", bevel, 42, places);
  checkFinish(AutoMovieArchetypeDrawerUnit.part({
    ...size, drawers: 3, leaf: 0.022, rearGap: 0.025, slideLength: 0.4,
    pullDiameter: 0.016, pullLength: 0.14, pullClearance: 0.035,
  }), "body-bottom", bevel, 42, places);
  checkFinish(AutoMovieArchetypeHingedCabinet.part({
    ...size, leaf: 0.025, swing: 105, pullLength: 0.16, pullHeight: 0.83,
    pullInset: 0.04, pullClearance: 0.04, pullDiameter: 0.015,
  }), "body-bottom", bevel, 42, places);
});
