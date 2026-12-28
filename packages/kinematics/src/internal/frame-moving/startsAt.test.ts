import assert from "node:assert/strict";
import { test } from "vitest";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { keptFrames } from "./keptFrames";
import { placeStarts } from "./placeStarts";
import { startsAt } from "./startsAt";

test("reverse chains settle each start once and place only the links named by it", () => {
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const work = [];
  for (const size of [8, 16]) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "starts", end: atMoment("end"), statements: [momentAt("end", 1)],
      bodies: Array.from({ length: size }, (_, i) => placeBody("box" + i, rig, {
        ...(i + 1 === size ? {} : { in: onBody("box" + (i + 1)) }),
        place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } },
      })),
    });
    let reads = 0;
    let slots = 0;
    const bodies = timed.staging.bodies.map((body) => ({
      ...body, get start() { ++reads; return body.start; },
    }));
    const answer = acceptStaged(placeStarts({
      staging: { ...timed.staging, bodies },
      passes: {
        sweepTree: timed.passes.sweepTree,
        placeFrames: (props) => {
          slots += Object.keys(props.links).length;
          return timed.passes.placeFrames(props);
        },
      },
    }));
    assert.deepEqual(answer.bodies.map(({ root }) => root.position.x), bodies.map((_, i) => size - i));
    work.push({ size, reads, slots });
    const ring = timed.staging.bodies.map((body, i) => i + 1 < size ? body : {
      ...body, start: { ...body.start!, in: { ...timed.staging.bodies[0]!.start!.in, body: 0 } },
    });
    assert.deepEqual(acceptStaged(placeStarts({
      staging: { ...timed.staging, bodies: ring },
      passes: { sweepTree: timed.passes.sweepTree, placeFrames: timed.passes.placeFrames },
    })).bodies, []);
  }
  assert.ok(work.every(({ size, reads, slots }) => reads <= 2 * size && slots <= size - 1), JSON.stringify(work));
});

test("one start per shared ancestor even when both halves of each frame read it", () => {
  for (const size of [1, 16, 32]) {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "tower", end: atMoment("end"),
      statements: [momentAt("end", 1)],
      bodies: Array.from({ length: size }, (_, index) => {
        const next = onBody(`box${index + 1}`);
        return placeBody(`box${index}`, rig, index + 1 === size ? {} : {
          in: { type: "aligned", place: next, attitude: next },
        });
      }),
    });
    const placed = placeStarts(timed);
    assert.ok(placed.success);
    assert.equal(placed.value.bodies.length, size);
    let visits = 0;
    const bodies = timed.staging.bodies.map((body) => {
      const start = body.start!;
      return { ...body, start: { ...start, get in() { ++visits; return start.in; } } };
    });
    const passes = { ...timed.passes, startsOf: () => placed };
    const seconds = timed.schedule.seconds;
    const all = acceptStaged(startsAt({ staging: { ...timed.staging, bodies }, passes }, seconds, 0));
    assert.deepEqual(all, placed.value.bodies);
    assert.equal(visits, size);
    const later = bodies.map((body, i) => i + 1 === size ? body : { ...body, from: 1 });
    assert.deepEqual(acceptStaged(startsAt({ staging: { ...timed.staging, bodies: later }, passes }, seconds, 1)), []);
  }
});

test("warnings stay with each declared start before a later failure and through a hold", () => {
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "line", end: atMoment("end"),
    statements: [momentAt("end", 1)],
    bodies: [placeBody("first", rig), placeBody("next", rig)],
  });
  const warning = stagingFinding({
    severity: "warning", kind: "uncalculated", segments: ["axis"], value: 0,
    expected: "A direction", reason: "The axis was left open.", fix: "State its direction.",
  });
  for (const fails of [false, true]) {
    let calls = 0;
    const passes: IPasses = {
      ...timed.passes,
      placeFrames: (props) => {
        ++calls;
        if (calls > 2) return timed.passes.placeFrames(props);
        if (fails && calls === 2)
          return { success: false, value: null, errors: [{ ...warning, severity: "error" }], warnings: [warning] };
        return { ...timed.passes.placeFrames(props), warnings: [warning] };
      },
    };
    const found = keptFrames({ ...timed, passes }, [{
      type: "derived", rule: { type: "held", at: atMoment("start"), frame: onBody("first") },
      of: [{ type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN }],
      statements: new Int32Array(), bodies: new Int32Array(), moment: 0,
    }], 1, "left", () => { throw new Error("A declared start needs no later pose."); });
    assert.equal(found.success, !fails);
    assert.deepEqual(found.warnings?.map(({ segments }) => segments),
      [0, 1].map((body) => ["bodies", body, "start", "in", "axis"]));
    if (!found.success)
      assert.deepEqual(found.errors.map(({ segments }) => segments), [["bodies", 1, "start", "in", "axis"]]);
  }
});
