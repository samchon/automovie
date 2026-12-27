import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSectionalDoor as SectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeRobotArm as RobotArm } from "../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeBellFrame as BellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin as Bin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetypeClimbingHold as ClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrosstie as Crosstie } from "../../models/architecture/structure/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier as CrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge as Drawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLoadingTower as LoadingTower } from "../../models/architecture/structure/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRopeStanchions as RopeStanchions } from "../../models/architecture/structure/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout as Roundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSeesaw as Seesaw } from "../../models/architecture/structure/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing as Swing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTrafficCone as TrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeValve as Valve } from "../../models/architecture/structure/AutoMovieArchetypeValve";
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
  const { above, height } = SectionalDoor.BUILD.handle;
  const lift = SectionalDoor.REFERENCE.height - (above + height / 2);
  const { drawn, detailed } = assertFitting((options) => SectionalDoor.create({
    ...SectionalDoor.REFERENCE, ...options,
  }, 7), "handle", "handle-0", [{ lift: [lift / 2] }, { lift: [lift] }]);
  assert.deepEqual([...drawn].sort(), ["handle-0", "panel-0", "panel-1", "panel-2", "panel-3"]);
  for (const part of detailed)
    if (part.name?.startsWith("panel-")) assertRibs(part, -SectionalDoor.REFERENCE.thickness / 2, 2);
});

test("RobotArm draws its plate through the public declaration", () => {
  const { fingerThickness, jaw } = RobotArm.REFERENCE;
  const { detailed } = assertFitting((options) => RobotArm.create({
    ...RobotArm.REFERENCE, ...options,
  }, 7), "plate", "plate", [{ leftFinger: [jaw / 4] }, { leftFinger: [jaw / 2] }]);
  assertRibs(detailed.find(({ name }) => name === "leftJaw")!, -fingerThickness / 2, 1);
  assertRibs(detailed.find(({ name }) => name === "rightJaw")!, fingerThickness / 2, 1);
});

test("BellFrame draws its bell-lip through the public declaration", () => {
  assertFitting((options) => BellFrame.create({
    ...BellFrame.REFERENCE, ...options,
  }, 7), "bell-lip");
});

test("Bin wheelieBin draws its lid through the public declaration", () => {
  assertFitting((options) => Bin.create({
    kind: "wheelieBin", ...options,
  }, 7), "lid");
});

test("ClimbingHold draws its ledge through the public declaration", () => {
  const { after } = assertFitting((options) => ClimbingHold.create({
    ...ClimbingHold.REFERENCE, ...options,
  }, 7), "ledge");
  const { width, rise, depth } = ClimbingHold.REFERENCE;
  const ledge = after("ledge");
  for (const side of [-1, 1])
    for (const end of [0, depth])
      assert.ok(ledge.some(({ x, y, z }) => Math.abs(x - side * width / 2) < 1e-7 &&
        Math.abs(y - rise) < 1e-7 && Math.abs(z - end) < 1e-7));
});

test("Crosstie draws its crosstie through the public declaration", () => {
  assertFitting((options) => Crosstie.create({
    ...Crosstie.REFERENCE, ...options,
  }, 7), "crosstie");
});

test("CrowdBarrier draws its rail-top through the public declaration", () => {
  assertFitting((options) => CrowdBarrier.create({
    ...CrowdBarrier.REFERENCE, ...options,
  }, 7), "rail-top");
});

test("Drawbridge draws its pin through the public declaration", () => {
  assertFitting((options) => Drawbridge.create({
    ...Drawbridge.REFERENCE, ...options,
  }, 7), "pin");
});

test("LoadingTower draws its platform through the public declaration", () => {
  assertFitting((options) => LoadingTower.create({
    ...LoadingTower.REFERENCE, ...options,
  }, 7), "platform");
});

test("RopeStanchions draws its leftPost-base through the public declaration", () => {
  assertFitting((options) => RopeStanchions.create({
    ...RopeStanchions.REFERENCE, ...options,
  }, 7), "leftPost-base");
});

test("Roundabout draws its platform through the public declaration", () => {
  assertFitting((options) => Roundabout.create({
    ...Roundabout.REFERENCE, ...options,
  }), "platform");
});

test("Seesaw draws its beam through the public declaration", () => {
  assertFitting((options) => Seesaw.create({
    ...Seesaw.REFERENCE, ...options,
  }), "beam");
});

test("Swing draws its seat through the public declaration", () => {
  assertFitting((options) => Swing.create({
    ...Swing.REFERENCE, ...options,
  }), "seat");
});

test("TrafficCone cone 18 in draws its base through the public declaration", () => {
  assertFitting((options) => TrafficCone.create({
    model: "cone 18 in", ...TrafficCone.REFERENCE["cone 18 in"], ...options,
  }, 7), "base");
});

test("Valve 4in draws its bonnet through the public declaration", () => {
  assertFitting((options) => Valve.create({
    model: "4in", ...Valve.REFERENCE["4in"], ...options,
  }, 7), "bonnet");
});

test("Bin dumpster draws its lid through the public declaration", () => {
  assertFitting((options) => Bin.create({
    kind: "dumpster", ...options,
  }, 7), "lid");
});

test("TrafficCone cone 28 in draws its base through the public declaration", () => {
  assertFitting((options) => TrafficCone.create({
    model: "cone 28 in", ...TrafficCone.REFERENCE["cone 28 in"], ...options,
  }, 7), "base");
});

test("Valve 6in draws its bonnet through the public declaration", () => {
  assertFitting((options) => Valve.create({
    model: "6in", ...Valve.REFERENCE["6in"], ...options,
  }, 7), "bonnet");
});
