import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeRobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSeesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
import { assertFitting } from "../test/archetypes/assertFitting";

/** Count the separate strips reaching the working face, in the part's own frame. */
function assertRibs(part: IAutoMovieModelPart, face: number, axis: 1 | 2): void {
  assert.ok(part.geometry.type === "mesh");
  const p = part.geometry.mesh.positions;
  const ends: number[] = [];
  let span = 0;
  for (let i = 0; i < p.length; i += 3) {
    const along = p[i + axis]!;
    span = Math.max(span, 2 * Math.abs(along));
    if (Math.abs(p[i]! - face) < 1e-12) ends.push(along);
  }
  ends.sort((a, b) => a - b);
  // Gaps between ribs exceed a sixteenth of the panel, each rib is narrower.
  assert.equal(ends.filter((value, i) => i === 0 || value - ends[i - 1]! > span / 16).length, 7, part.id);
}

test("SectionalDoor draws its handle through the public declaration", () => {
  const { above, height } = AutoMovieArchetypeSectionalDoor.BUILD.handle;
  const lift = AutoMovieArchetypeSectionalDoor.REFERENCE.height - (above + height / 2);
  const { drawn, detailed } = assertFitting((options) => AutoMovieArchetypeSectionalDoor.create({
    ...AutoMovieArchetypeSectionalDoor.REFERENCE, ...options,
  }, 7), "handle", "handle-0", [{ lift: [lift / 2] }, { lift: [lift] }]);
  assert.deepEqual([...drawn].sort(), ["handle-0", "panel-0", "panel-1", "panel-2", "panel-3"]);
  for (const part of detailed)
    if (part.name?.startsWith("panel-")) assertRibs(part, -AutoMovieArchetypeSectionalDoor.REFERENCE.thickness / 2, 2);
});

test("RobotArm draws its plate through the public declaration", () => {
  const { fingerThickness, jaw } = AutoMovieArchetypeRobotArm.REFERENCE;
  const { detailed } = assertFitting((options) => AutoMovieArchetypeRobotArm.create({
    ...AutoMovieArchetypeRobotArm.REFERENCE, ...options,
  }, 7), "plate", "plate", [{ leftFinger: [jaw / 4] }, { leftFinger: [jaw / 2] }]);
  assertRibs(detailed.find(({ name }) => name === "leftJaw")!, -fingerThickness / 2, 1);
  assertRibs(detailed.find(({ name }) => name === "rightJaw")!, fingerThickness / 2, 1);
});

test("BellFrame draws its bell-lip through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeBellFrame.create({
    ...AutoMovieArchetypeBellFrame.REFERENCE, ...options,
  }, 7), "bell-lip");
});

test("Bin wheelieBin draws its lid through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeBin.create({
    kind: "wheelieBin", ...options,
  }, 7), "lid");
});

test("ClimbingHold draws its ledge through the public declaration", () => {
  const { after } = assertFitting((options) => AutoMovieArchetypeClimbingHold.create({
    ...AutoMovieArchetypeClimbingHold.REFERENCE, ...options,
  }, 7), "ledge");
  const { width, rise, depth } = AutoMovieArchetypeClimbingHold.REFERENCE;
  const ledge = after("ledge");
  for (const side of [-1, 1])
    for (const end of [0, depth])
      assert.ok(ledge.some(({ x, y, z }) => Math.abs(x - side * width / 2) < 1e-7 &&
        Math.abs(y - rise) < 1e-7 && Math.abs(z - end) < 1e-7));
});

test("Crosstie draws its crosstie through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeCrosstie.create({
    ...AutoMovieArchetypeCrosstie.REFERENCE, ...options,
  }, 7), "crosstie");
});

test("CrowdBarrier draws its rail-top through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeCrowdBarrier.create({
    ...AutoMovieArchetypeCrowdBarrier.REFERENCE, ...options,
  }, 7), "rail-top");
});

test("Drawbridge draws its pin through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeDrawbridge.create({
    ...AutoMovieArchetypeDrawbridge.REFERENCE, ...options,
  }, 7), "pin");
});

test("LoadingTower draws its platform through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeLoadingTower.create({
    ...AutoMovieArchetypeLoadingTower.REFERENCE, ...options,
  }, 7), "platform");
});

test("RopeStanchions draws its leftPost-base through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeRopeStanchions.create({
    ...AutoMovieArchetypeRopeStanchions.REFERENCE, ...options,
  }, 7), "leftPost-base");
});

test("Roundabout draws its platform through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeRoundabout.create({
    ...AutoMovieArchetypeRoundabout.REFERENCE, ...options,
  }), "platform");
});

test("Seesaw draws its beam through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSeesaw.create({
    ...AutoMovieArchetypeSeesaw.REFERENCE, ...options,
  }), "beam");
});

test("Swing draws its seat through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeSwing.create({
    ...AutoMovieArchetypeSwing.REFERENCE, ...options,
  }), "seat");
});

test("TrafficCone cone 18 in draws its base through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeTrafficCone.create({
    model: "cone 18 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 18 in"], ...options,
  }, 7), "base");
});

test("Valve 4in draws its bonnet through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeValve.create({
    model: "4in", ...AutoMovieArchetypeValve.REFERENCE["4in"], ...options,
  }, 7), "bonnet");
});

test("Bin dumpster draws its lid through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeBin.create({
    kind: "dumpster", ...options,
  }, 7), "lid");
});

test("TrafficCone cone 28 in draws its base through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeTrafficCone.create({
    model: "cone 28 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 28 in"], ...options,
  }, 7), "base");
});

test("Valve 6in draws its bonnet through the public declaration", () => {
  assertFitting((options) => AutoMovieArchetypeValve.create({
    model: "6in", ...AutoMovieArchetypeValve.REFERENCE["6in"], ...options,
  }, 7), "bonnet");
});
