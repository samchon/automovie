import type { IAutoMovieStagingDemand } from "@automovie/interface";
import { AutoMovieKinematicsStagingOpening } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { read } from "../test/read";
import { registerPasses } from "./registerPasses";
import { resolveDemand } from "./resolveDemand";

const [SLEDGE, BARRIER] = [0, 1];

describe("What a consumer asks of a staging", (): void => {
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
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const opened = read(db, (context) =>
    AutoMovieKinematicsStagingOpening.read({ passes: register(context), staging: createRidingBarrier(), rig: () => assert.fail("Every rig is stated in place.") }));
  db.close();
  assert.ok(opened.success);
  return opened.value;
}
