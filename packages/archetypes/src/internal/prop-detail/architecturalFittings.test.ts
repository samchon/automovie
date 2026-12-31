import type { IAutoMovieModelPart } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBellFrame } from "../../templates/architecture/AutoMovieArchetypeBellFrame";
import { AutoMovieArchetypeBin } from "../../templates/architecture/AutoMovieArchetypeBin";
import { AutoMovieArchetypeClimbingHold } from "../../templates/architecture/AutoMovieArchetypeClimbingHold";
import { AutoMovieArchetypeCrosstie } from "../../templates/architecture/AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier } from "../../templates/architecture/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeDrawbridge } from "../../templates/architecture/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypeLoadingTower } from "../../templates/architecture/AutoMovieArchetypeLoadingTower";
import { AutoMovieArchetypeRobotArm } from "../../templates/architecture/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeRopeStanchions } from "../../templates/architecture/AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeRoundabout } from "../../templates/architecture/AutoMovieArchetypeRoundabout";
import { AutoMovieArchetypeSectionalDoor } from "../../templates/architecture/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypeSeesaw } from "../../templates/architecture/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeSwing } from "../../templates/architecture/AutoMovieArchetypeSwing";
import { AutoMovieArchetypeTrafficCone } from "../../templates/architecture/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeValve } from "../../templates/architecture/AutoMovieArchetypeValve";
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
  const { drawn, detailed } = assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeSectionalDoor.part({ ...AutoMovieArchetypeSectionalDoor.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "handle",
    "handle-0",
    [{ lift: [lift / 2] }, { lift: [lift] }],
  );
  assert.deepEqual([...drawn].sort(), ["handle-0", "panel-0", "panel-1", "panel-2", "panel-3"]);
  for (const part of detailed)
    if (part.name?.startsWith("panel-")) assertRibs(part, -AutoMovieArchetypeSectionalDoor.REFERENCE.thickness / 2, 2);
});

test("RobotArm draws its plate through the public declaration", () => {
  const { fingerThickness, jaw } = AutoMovieArchetypeRobotArm.REFERENCE;
  const { detailed } = assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeRobotArm.part({ ...AutoMovieArchetypeRobotArm.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "plate",
    "plate",
    [{ leftFinger: [jaw / 4] }, { leftFinger: [jaw / 2] }],
  );
  assertRibs(detailed.find(({ name }) => name === "leftJaw")!, -fingerThickness / 2, 1);
  assertRibs(detailed.find(({ name }) => name === "rightJaw")!, fingerThickness / 2, 1);
});

test("BellFrame draws its bell-lip through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeBellFrame.part({ ...AutoMovieArchetypeBellFrame.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "bell-lip",
  );
});

test("Bin wheelieBin draws its lid through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeBin.part({ kind: "wheelieBin" }),
      { ...options, seed: 7 },
    ),
    "lid",
  );
});

test("ClimbingHold draws its ledge through the public declaration", () => {
  const { after } = assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeClimbingHold.part({ ...AutoMovieArchetypeClimbingHold.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "ledge",
  );
  const { width, rise, depth } = AutoMovieArchetypeClimbingHold.REFERENCE;
  const ledge = after("ledge");
  for (const side of [-1, 1])
    for (const end of [0, depth])
      assert.ok(ledge.some(({ x, y, z }) => Math.abs(x - side * width / 2) < 1e-7 &&
        Math.abs(y - rise) < 1e-7 && Math.abs(z - end) < 1e-7));
});

test("Crosstie draws its crosstie through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeCrosstie.part({ ...AutoMovieArchetypeCrosstie.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "crosstie",
  );
});

test("CrowdBarrier draws its rail-top through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeCrowdBarrier.part({ ...AutoMovieArchetypeCrowdBarrier.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "rail-top",
  );
});

test("Drawbridge draws its pin through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeDrawbridge.part({ ...AutoMovieArchetypeDrawbridge.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "pin",
  );
});

test("LoadingTower draws its platform through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeLoadingTower.part({ ...AutoMovieArchetypeLoadingTower.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "platform",
  );
});

test("RopeStanchions draws its leftPost-base through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeRopeStanchions.part({ ...AutoMovieArchetypeRopeStanchions.REFERENCE }),
      { ...options, seed: 7 },
    ),
    "leftPost-base",
  );
});

test("Roundabout draws its platform through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeRoundabout.part({ ...AutoMovieArchetypeRoundabout.REFERENCE }),
      options,
    ),
    "platform",
  );
});

test("Seesaw draws its beam through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeSeesaw.part({ ...AutoMovieArchetypeSeesaw.REFERENCE }),
      options,
    ),
    "beam",
  );
});

test("Swing draws its seat through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeSwing.part({ ...AutoMovieArchetypeSwing.REFERENCE }),
      options,
    ),
    "seat",
  );
});

test("TrafficCone cone 18 in draws its base through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeTrafficCone.part({
        model: "cone 18 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 18 in"],
      }),
      { ...options, seed: 7 },
    ),
    "base",
  );
});

test("Valve 4in draws its bonnet through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeValve.part({
        model: "4in", ...AutoMovieArchetypeValve.REFERENCE["4in"],
      }),
      { ...options, seed: 7 },
    ),
    "bonnet",
  );
});

test("Bin dumpster draws its lid through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeBin.part({ kind: "dumpster" }),
      { ...options, seed: 7 },
    ),
    "lid",
  );
});

test("TrafficCone cone 28 in draws its base through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeTrafficCone.part({
        model: "cone 28 in", ...AutoMovieArchetypeTrafficCone.REFERENCE["cone 28 in"],
      }),
      { ...options, seed: 7 },
    ),
    "base",
  );
});

test("Valve 6in draws its bonnet through the public declaration", () => {
  assertFitting(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeValve.part({
        model: "6in", ...AutoMovieArchetypeValve.REFERENCE["6in"],
      }),
      { ...options, seed: 7 },
    ),
    "bonnet",
  );
});
