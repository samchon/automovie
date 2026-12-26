import { nclose } from "@automovie/config";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";

test("a chain of coupled hinges needs a standing leader only when no base leads it", () => {
  const read = (count: number, moving: boolean, reverse = false) => {
    const parents = Array.from({ length: count + 2 }, (_, i) => i === 0 ? -1 : moving ? i - 1 : 0);
    const couplings = Array.from({ length: count }, (_, i) => ({
      type: "table" as const,
      id: `gear${i}`,
      leader: { of: `j${i + 1}` },
      follower: { of: `j${i + 2}` },
      rows: [{ leader: -40, follower: 40 }, { leader: 40, follower: -40 }],
    }));
    const rig: IAutoMovieRig = { ...drawRig(parents), couplings: reverse ? couplings.reverse() : couplings };
    const start = { of: "j1", value: 10 };
    const { staging, schedule } = stageBases([rig], [[start]], moving ? [{
      from: 0, to: 1, keys: [[0, [start]], [1, [{ ...start, value: 30 }]]],
    }] : [], 1);
    const body = staging.bodies[0]!;
    let reads = 0;
    const observed = body.rig.couplings.map((one) => {
      assert.equal(one.type, "table");
      return { ...one, get type(): "table" { ++reads; return one.type; } };
    });
    const laid = AutoMovieKinematicsBaseLaying.lay({
      staging: { ...staging, bodies: [{ ...body, rig: { ...body.rig, couplings: observed } }] },
      schedule, carried: [],
    });
    assert.ok(laid.success);
    assert.deepEqual(laid.warnings ?? [], []);
    const result = laid.value[0]!;
    // Equal gears turn in opposite directions. Halfway through the stroke
    // the driver is at the mean of its two angles.
    for (const [i, curve] of result.coordinates.entries()) {
      const sign = i % 2 === 0 ? 1 : -1;
      assert.ok(nclose(result.still[i]!, sign * 10, 0));
      if (moving) assert.ok(nclose(evaluateStagedCurve(curve, 0.5)[0]!, sign * 20, 0));
      else assert.equal(curve, null);
    }
    return { reads, result };
  };
  const small = read(4, true);
  const large = read(8, true);
  const unled = read(8, false);
  assert.deepEqual(read(8, true, true).result, large.result);
  assert.ok(unled.reads > large.reads);
  assert.ok(large.reads <= 2 * small.reads, `${small.reads} to ${large.reads} coupling reads`);
});
