import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { STATIONERY_DRAW_UNITS } from "./STATIONERY_DRAW_UNITS";
import type { StationeryDrawAffordance } from "./StationeryDrawAffordance";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import { addPanelContactsStationeryDraw } from "./addPanelContactsStationeryDraw";

function panel(width: number, length: number, thick: number, inset: number, rides?: "fold") {
  const builder: AutoMovieArchetypeBuilder<StationeryDrawAffordance, StationeryDrawDimension> = new AutoMovieArchetypeBuilder<
    StationeryDrawAffordance,
    StationeryDrawDimension
  >({
    material: "paper",
    name: "panel",
    draw: new AutoMovieArchetypeDrawSession<StationeryDrawDimension>("panel", STATIONERY_DRAW_UNITS, undefined),
  });
  builder.box("sheet", { x: width, y: thick, z: length }, { x: 0, y: thick / 2, z: 0 });
  if (rides !== undefined)
    builder.affordance({
      id: "fold",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
      extent: null,
      travel: 180,
      parts: ["sheet"],
    });
  addPanelContactsStationeryDraw(builder, { width, length, thick }, inset, rides);
  return builder.build(0.005);
}

describe("addPanelContactsStationeryDraw", (): void => {
  test("pinches the panel's front edge through its thickness, the inset back from it", (): void => {
    const sheet = panel(0.21, 0.297, 0.0001, 0.02);
    const grip = sheet.affordance("grip");
    near(grip.frame.translation, { x: 0, y: 0.00005, z: 0.297 / 2 - 0.02 });
    near(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.equal(grip.aperture, 0.0001);
    assert.equal(grip.length, 0.21);
  });

  test("faces the whole top, riding the fold only when one is named", (): void => {
    const flat = panel(0.232, 0.349, 0.003, 0.01);
    const face = flat.affordance("face");
    near(face.frame.translation, { x: 0, y: 0.003, z: 0 });
    assert.equal(face.width, 0.232);
    assert.equal(face.depth, 0.349);
    assert.equal(face.rides, undefined);
    assert.equal(panel(0.11, 0.25, 0.007, 0.01, "fold").affordance("face").rides, "fold");
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
