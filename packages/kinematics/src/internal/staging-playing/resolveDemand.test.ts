import type { IAutoMovieStagingDemand } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingOpening } from "../../services/AutoMovieKinematicsStagingOpening";
import { bindPasses } from "../test/bindPasses";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { readStaged } from "../test/readStaged";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { compileStagingMotion } from "./compileStagingMotion";
import { continueStaging } from "./continueStaging";
import { resolveDemand } from "./resolveDemand";

const [SLEDGE, BARRIER] = [0, 1];

describe("What a consumer asks of a staging", (): void => {
  test("a distance needs both participants, including an unseen obstacle's path", () => {
    for (const shared of [false, true]) {
      const drive = createDrive(shared ? [] : [{
        type: "meeting", id: "gap", during: spanOf(atMoment("begin")),
        a: { bodies: ["crate"] }, b: { bodies: ["cart"] }, law: { type: "clear", margin: 0.01 },
      }]);
      const opened = AutoMovieKinematicsStagingOpening.read({
        passes: bindPasses(), staging: shared ? { ...drive, clearance: { margin: 0.01 } } : drive,
        rig: () => assert.fail("All rigs are inline."),
      });
      assert.ok(opened.success);
      const { staging, reads } = opened.value;
      const demand = resolveDemand({ outputs: [{ body: "crate" }] }).trace(staging, reads);
      assert.ok(demand);
      const names = Array.from(demand.statements, (index) => staging.statements[index]!.statement.id);
      assert.ok(names.includes("drives"));
      if (!shared) assert.ok(names.includes("gap"));
      const bodies = new Set(demand.unknowns.map(({ unknown }) => staging.bodies[unknown.body]!.id));
      assert.deepEqual(bodies, new Set(shared ? ["crate", "cart", "box"] : ["crate", "cart"]));
    }
  });

  test("a partial pose cannot initialize a later body, while a fully read neighbour can", () => {
    const drive = createDrive([]);
    const arm = placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true);
    const staging = { ...drive, bodies: [drive.bodies[0]!, arm, drive.bodies[2]!] };
    const passes = bindPasses();
    const rig = (): never => assert.fail("All rigs are inline.");
    const result = compileStagingMotion({
      passes, staging, rig, continues: null,
      demand: { outputs: [{ body: "cart" }, { body: "arm", links: ["root"] }] },
    });
    assert.ok(result.value?.timed);
    const { motion, timed } = result.value;
    assert.deepEqual(motion.unread?.map(({ body, root, coordinates }) => [body, root, ...coordinates]), [
      [1, false, 0], [2, true],
    ]);
    const state = AutoMovieKinematicsMotionPlaying.state({ motion, second: motion.interval.end, side: "left" });
    assert.ok(state.success);
    const resumed = continueStaging({
      ...timed.staging, bodies: timed.staging.bodies.map((body) => ({ ...body, start: null })),
    }, state.value);
    assert.deepEqual(resumed.bodies.map(({ start }) => start !== null), [true, false, false]);
    const opening = AutoMovieKinematicsStagingOpening.read({
      passes, rig, continues: state.value,
      staging: { ...staging, bodies: staging.bodies.map(({ start, ...body }) => body) },
    });
    assert.ok(!opening.success);
    for (const id of ["arm", "box"])
      assert.ok(opening.errors.some(({ value }) => value === id));
    assert.ok(AutoMovieKinematicsStagingOpening.read({ passes, rig, continues: state.value, staging }).success);
  });

  test("a coarser viewing clock leaves the separation of declared keys intact", () => {
    const drive = createDrive([
      momentAt("after", 2.003),
      {
        type: "keys", id: "turn", body: "arm", pace: { type: "keyed" },
        keys: [
          { at: atMoment("half"), values: [{ of: "h0", axis: "turn", value: 0 }] },
          { at: atMoment("after"), values: [{ of: "h0", axis: "turn", value: 1 }] },
        ],
      },
    ]);
    const staging = { ...drive, bodies: [...drive.bodies, placeBody("arm", createReachRig("arm", ["y"], 1, 0))] };
    const declared = readStaged(staging);
    assert.ok(declared.success);
    const consumer = resolveDemand({ tolerance: { time: 0.01 } });
    const viewed = readStaged(consumer.applyToStaging(staging));
    assert.ok(viewed.success);
    assert.deepEqual(viewed.value.durations, declared.value.durations);
  });

  test("it is read up to its end unless a second is named, and never before its beginning", (): void => {
    assert.deepEqual([undefined, {}, { horizon: 1.5 }, { horizon: -5 }].map((demand) => resolveDemand(demand).horizon), [Infinity, Infinity, 1.5, 0]);
  });

  test("a tolerance may be coarser than the declared one and never finer", (): void => {
    const staging = createRidingBarrier();
    assert.deepEqual(staging.tolerance, { distance: 0.001, angle: 0.1, time: 0.001 });
    assert.deepEqual(resolveDemand({ tolerance: { distance: 0.01, angle: 0.01 } }).applyToStaging(staging).tolerance, { distance: 0.01, angle: 0.1, time: 0.001 });
    for (const tolerance of [{}, { distance: -1, angle: 0 }]) assert.equal(resolveDemand({ tolerance }).applyToStaging(staging), staging);
  });

  test("a body is read with what bears it, and only with the joints that its links or channels name", (): void => {
    const opened = open();
    const needed = (output: IAutoMovieStagingDemand.IOutput): { readonly bodies: readonly number[]; readonly hinge: boolean } => {
      const demand = resolveDemand({ outputs: [output] }).trace(opened.staging, opened.reads);
      assert.ok(demand !== null);
      const unknowns = demand.unknowns.map(({ unknown }) => unknown);
      return {
        bodies: [...new Set(unknowns.map(({ body }) => body))].sort(),
        hinge: unknowns.some(({ body, coordinates }) => body === BARRIER && coordinates.length > 0),
      };
    };
    assert.deepEqual(needed({ body: "barrier" }), { bodies: [SLEDGE, BARRIER], hinge: true });
    // The bar hangs on the hinge, and the post does not.
    assert.deepEqual(needed({ body: "barrier", links: ["bar"] }), { bodies: [SLEDGE, BARRIER], hinge: true });
    assert.deepEqual(needed({ body: "barrier", links: ["post"] }), { bodies: [SLEDGE, BARRIER], hinge: false });
    // A channel is named by its joint alone or with its axis.
    for (const channel of ["hinge", "hinge.lift"]) assert.ok(needed({ body: "barrier", links: [], channels: [channel] }).hinge, channel);
    for (const nothing of [{ body: "barrier", links: ["roof"], channels: ["hinge.slide"] }, { body: "nobody" }])
      assert.deepEqual(needed(nothing), { bodies: [], hinge: false });
    const all = opened.staging.bodies.map(({ id }) => ({ body: id }));
    const trace = (outputs: readonly IAutoMovieStagingDemand.IOutput[]) =>
      resolveDemand({ outputs }).trace(opened.staging, opened.reads);
    assert.equal(trace(all), null);
    for (const outputs of [[...all].reverse(), [all[0]!, all[0]!], [{ ...all[0]!, links: [] }, all[1]!], []])
      assert.notEqual(trace(outputs), null);
    for (const count of [8, 16]) {
      let reads = 0;
      const rig = opened.staging.bodies[BARRIER]!.rig;
      const body = { ...opened.staging.bodies[BARRIER]!, rig: {
        ...rig,
        links: rig.links.map((link) => ({ ...link, get id() { ++reads; return link.id; } })),
      } };
      const outputs = Array.from({ length: count }, () => ({ body: "barrier", links: ["bar", "post", "missing"] }));
      const staging = { ...opened.staging, bodies: opened.staging.bodies.map((one, i) => i === BARRIER ? body : one) };
      const got = resolveDemand({ outputs }).trace(staging, opened.reads);
      assert.deepEqual(got, trace(outputs));
      assert.equal(reads, rig.links.length);
    }
    assert.equal(resolveDemand({}).trace(opened.staging, opened.reads), null);
  });

  test("point demand caps horizon, preserves right-side limit across an interior choice, and trims prefix pieces (#8545)", (): void => {
    assert.equal(resolveDemand({ point: { second: 1.5 } }).horizon, 1.5);
    assert.equal(resolveDemand({ point: { second: 1.5 } }).pointOnly, true);
    assert.equal(resolveDemand({ point: { second: 1.5 }, horizon: 2 }).horizon, 2);
    assert.equal(resolveDemand({ point: { second: 1.5 }, horizon: 2 }).pointOnly, false);
    assert.equal(resolveDemand({ point: { second: 1.5 }, report: true }).pointOnly, false);

    // Build a 4-second staging with a choice at t = 2 that accelerates `box` to x = 2 at t = 3,
    // plus an earlier beat [0, 1] and a later beat [3, 4].
    const base = createDrive([
      momentAt("one", 1),
      momentAt("three", 3),
      {
        type: "choice",
        id: "chooses",
        at: atMoment("half"),
        groups: [
          {
            id: "moves",
            when: {
              type: "within",
              within: { least: 1 },
              measure: {
                type: "distance",
                from: { type: "world" },
                to: { type: "body", body: "cart" },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            statements: [
              {
                type: "path",
                id: "launch",
                during: spanOf(atMoment("half"), atMoment("three")),
                pace: { type: "even", ramp: 0 },
                course: {
                  type: "points",
                  frame: { type: "body", body: "box" },
                  in: { type: "world" },
                  attitude: { type: "free" },
                  points: [
                    { place: { x: 1, y: 0, z: 0 }, velocity: { x: 2, y: 0, z: 0 } },
                    { place: { x: 3, y: 0, z: 0 }, velocity: { x: 2, y: 0, z: 0 } },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        type: "path",
        id: "late",
        during: spanOf(atMoment("three"), atMoment("end")),
        pace: { type: "even", ramp: 0 },
        course: {
          type: "points",
          frame: { type: "body", body: "box" },
          in: { type: "world" },
          attitude: { type: "free" },
          points: [
            { place: { x: 3, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
            { place: { x: 4, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
          ],
        },
      },
    ]);
    const staging = {
      ...base,
      bodies: base.bodies.filter(({ id }) => id !== "crate"),
    };
    const passes = bindPasses();
    const rig = (): never => assert.fail("All rigs are inline.");
    const full = compileStagingMotion({ passes, staging, rig, continues: null });
    assert.ok(full.success, full.success ? "" : JSON.stringify(full.errors));
    const fullReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: full.value.motion }).value;
    const expectedRight = fullReader.read({ second: 2, side: "right", rates: true });
    const expectedLeft = fullReader.read({ second: 2, side: "left", rates: true });
    const boxIndex = full.value.motion.bodies.findIndex(({ id }) => id === "box");
    const fullRightBody = expectedRight.bodies[boxIndex]!;
    const fullLeftBody = expectedLeft.bodies[boxIndex]!;
    assert.ok(fullRightBody.type === "present" && fullLeftBody.type === "present");
    // Confirm actual velocity jump across t = 2: 0 m/s on left, +2 m/s on right.
    assert.ok(Math.abs(fullLeftBody.velocities![0]!) < 1e-6);
    assert.ok(Math.abs(fullRightBody.velocities![0]! - 2) < 1e-3);

    // 1. Right-sided point demand at t = 2: preserves post-choice velocity (+2 m/s),
    // trims prefix before 2.0, and writes strictly fewer curve pieces than full compilation.
    const countWritten = (demand?: IAutoMovieStagingDemand) => {
      let writePieces: number = 0;
      let writeSegments: number = 0;
      const compiled = compileStagingMotion({
        passes: {
          ...passes,
          writeMotion(unit, props) {
            writePieces += props.pieces.length;
            for (const p of props.pieces)
              if (p.place) writeSegments += p.place.times.length - 1;
            return passes.writeMotion(unit, props);
          },
        },
        staging,
        rig,
        continues: null,
        ...(demand === undefined ? {} : { demand }),
      });
      assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
      const motionSegments: number = compiled.value.motion.curves.reduce(
        (sum, c) => sum + (c.times.length - 1),
        0,
      );
      return { compiled: compiled.value, writePieces, writeSegments, motionSegments };
    };
    const fullCounted = countWritten();
    const rightCounted = countWritten({ point: { second: 2, side: "right" } });
    const rightPoint = rightCounted.compiled;
    assert.equal(rightPoint.motion.interval.start, 2);
    assert.ok(rightPoint.motion.interval.end > 2 && rightPoint.motion.interval.end <= 2 + staging.tolerance.time + 1e-12);
    assert.ok(
      rightCounted.writeSegments < fullCounted.writeSegments,
      `right point demand must write fewer curve segments to writeMotion than full (${rightCounted.writeSegments} vs ${fullCounted.writeSegments})`,
    );
    assert.ok(
      rightCounted.motionSegments < fullCounted.motionSegments,
      `right point demand must write fewer motion curve segments than full (${rightCounted.motionSegments} vs ${fullCounted.motionSegments})`,
    );
    const rightSample = AutoMovieKinematicsMotionPlaying.prepare({ motion: rightPoint.motion })
      .value.read({ second: 2, side: "right", rates: true });
    assert.deepEqual(rightSample.bodies[boxIndex], fullRightBody);

    // 2. Left-sided point demand at t = 2: preserves pre-choice velocity (0 m/s), trims prefix before 2 - tol, and skips post-choice leg!
    const leftCounted = countWritten({ point: { second: 2, side: "left" } });
    const leftPoint = leftCounted.compiled;
    assert.ok(leftPoint.motion.interval.start > 0 && leftPoint.motion.interval.start < 2);
    assert.equal(leftPoint.motion.interval.end, 2);
    assert.ok(
      leftCounted.writeSegments < fullCounted.writeSegments,
      `left point demand must write fewer curve segments to writeMotion than full (${leftCounted.writeSegments} vs ${fullCounted.writeSegments})`,
    );
    assert.ok(
      leftCounted.motionSegments < fullCounted.motionSegments,
      `left point demand must write fewer motion curve segments than full (${leftCounted.motionSegments} vs ${fullCounted.motionSegments})`,
    );
    const leftSample = AutoMovieKinematicsMotionPlaying.prepare({ motion: leftPoint.motion })
      .value.read({ second: 2, side: "left", rates: true });
    assert.deepEqual(leftSample.bodies[boxIndex], fullLeftBody);

    // 3. Moving-reference / constrained-end control: requesting only the carried `crate` at a sided point
    // expands dependencies to include its moving carrier `cart` while trimming prefix segments and preserving parity.
    const carriedStaging = createDrive([
      {
        type: "relation",
        id: "rides",
        during: spanOf(atMoment("begin"), atMoment("end")),
        meet: "frames",
        a: { type: "body", body: "cart", frame: "top" },
        b: { type: "body", body: "crate", frame: "under" },
      },
    ]);
    const carriedFull = compileStagingMotion({ passes, staging: carriedStaging, rig, continues: null });
    assert.ok(carriedFull.success, carriedFull.success ? "" : JSON.stringify(carriedFull.errors));
    const carriedPoint = compileStagingMotion({
      passes,
      staging: carriedStaging,
      rig,
      continues: null,
      demand: { outputs: [{ body: "crate" }], point: { second: 2, side: "right" } },
    });
    assert.ok(carriedPoint.success, carriedPoint.success ? "" : JSON.stringify(carriedPoint.errors));
    assert.equal(carriedPoint.value.motion.interval.start, 2);
    const crateIdx = carriedFull.value.motion.bodies.findIndex(({ id }) => id === "crate");
    const fullCrate = AutoMovieKinematicsMotionPlaying.prepare({ motion: carriedFull.value.motion })
      .value.read({ second: 2, side: "right", rates: true }).bodies[crateIdx]!;
    const pointCrate = AutoMovieKinematicsMotionPlaying.prepare({ motion: carriedPoint.value.motion })
      .value.read({ second: 2, side: "right", rates: true }).bodies[crateIdx]!;
    assert.deepEqual(pointCrate, fullCrate);
  });

  test("demand attributes work to a required goal on an unrequested body and omits it when optional (#8561)", (): void => {
    const withGoal = (required: boolean) => {
      const base = createDrive([
        {
          type: "goal",
          id: "must-reach",
          required,
          when: { type: "moment", at: atMoment("end") },
          aim: {
            type: "frame",
            in: { type: "world" },
            frame: { type: "body", body: "box" },
            hold: {
              x: { type: "held", value: 2 },
              y: { type: "held", value: 0 },
              z: { type: "held", value: 0 },
            },
          },
        },
      ]);
      const staging = { ...base, bodies: base.bodies.filter(({ id }) => id !== "crate") };
      const opened = AutoMovieKinematicsStagingOpening.read({
        passes: bindPasses(),
        staging,
        rig: () => assert.fail("All rigs are inline."),
      });
      assert.ok(opened.success);
      const traced = resolveDemand({ outputs: [{ body: "cart" }] }).trace(
        opened.value.staging,
        opened.value.reads,
      );
      assert.ok(traced !== null);
      return {
        bodies: new Set(traced.unknowns.map(({ unknown }) => opened.value.staging.bodies[unknown.body]!.id)),
        statements: new Set(Array.from(traced.statements, (i) => opened.value.staging.statements[i]!.statement.id)),
      };
    };
    const requiredDemand = withGoal(true);
    assert.equal(requiredDemand.bodies.has("box"), true);
    assert.equal(requiredDemand.statements.has("must-reach"), true);

    const optionalDemand = withGoal(false);
    assert.equal(optionalDemand.bodies.has("box"), false);
    assert.equal(optionalDemand.statements.has("must-reach"), false);
  });
});

function open(): NonNullable<ReturnType<typeof AutoMovieKinematicsStagingOpening.read>["value"]> {
  const opened = AutoMovieKinematicsStagingOpening.read({ passes: bindPasses(), staging: createRidingBarrier(), rig: () => assert.fail("Every rig is stated in place.") });
  assert.ok(opened.success);
  return opened.value;
}
