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
});

function open(): NonNullable<ReturnType<typeof AutoMovieKinematicsStagingOpening.read>["value"]> {
  const opened = AutoMovieKinematicsStagingOpening.read({ passes: bindPasses(), staging: createRidingBarrier(), rig: () => assert.fail("Every rig is stated in place.") });
  assert.ok(opened.success);
  return opened.value;
}
