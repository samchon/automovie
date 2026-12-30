import type { IAutoMovieRigSolid } from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IPoseSolids } from "./IPoseSolids";
import { prepareTargetReader } from "./prepareTargetReader";

const plate: IAutoMovieRigSolid = {
  kind: "mesh", id: "plate", material: "stone", transform: TRIAL_ORIGIN, closed: false,
  positions: Float64Array.of(-2, -2, 0, 2, -2, 0, 0, 2, 0), indices: Uint32Array.of(0, 1, 2),
};
const ball = (radius: number): IAutoMovieRigSolid => ({
  kind: "sphere", id: "ball", material: "stone", transform: TRIAL_ORIGIN, radius,
});

function prepare(solids: readonly IAutoMovieRigSolid[]) {
  return acceptStaged(AutoMoviePhysicsClearancePreparing.prepare({
    links: solids.map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  }));
}

test.each([4, 8])("a second pose keeps mesh preparation and the surviving numbers of %i rows", (count) => {
  const original = prepare([plate, ...Array.from({ length: count }, (_, i) => ball(0.1 + i / 100))]);
  let gathers = 0;
  const bodies = { ...original, get trees() { ++gathers; return original.trees; } };
  const first = Int32Array.from(original.links.keys());
  const pairs = Array.from({ length: count }, (_, i) => ({
    statement: null, rank: 0 as const,
    pair: { type: "apart" as const, a: i + 1, b: 0, gap: 0.05 },
  }));
  const solids: IPoseSolids["solids"] = { bodies, pairs, first, slack: 0.01 };
  const places = new Float64Array(7 * first.length);
  for (const link of first) {
    places[7 * link + 6] = 1;
    if (link) places[7 * link + 2] = 0.3;
  }
  const bind = prepareTargetReader();
  const check = (selection: number[], cutoff: number, changed = solids) => {
    const reader = bind(changed);
    const found = reader.read(places, cutoff, selection);
    const cold = AutoMoviePhysicsClearanceReading.read({
      bodies: original, places, pairs: selection.map((i) => changed.pairs[i]!.pair), near: cutoff,
    });
    assert.ok(cold.success);
    assert.deepEqual(found, cold);
  };
  check([...pairs.keys()], 0.02);
  assert.ok(gathers > 0);
  gathers = 0;
  places[7 * count + 2] = 0.19;
  const surviving = [count - 1, 1, count - 1];
  check(surviving, 0.03, { ...solids, pairs: pairs.map((row) => ({ ...row, pair: { ...row.pair } })) });
  assert.equal(gathers, 0);
  pairs[1]!.pair.gap = 0.12;
  check(surviving, 0.03);
  assert.ok(gathers > 0);
  gathers = 0;
  pairs.reverse();
  check(surviving, 0.03);
  assert.ok(gathers > 0);
});

test("the same link numbers with a changed selection or replacement mesh use the new distance", () => {
  const bodies = prepare([ball(0.25), plate]);
  const first = Int32Array.of(0, 1);
  const pair = { type: "apart", a: 0, b: 1, gap: 0 } as const;
  const bind = prepareTargetReader();
  const places = Float64Array.of(0, 0, 0.5, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const read = (current: typeof bodies, a?: typeof bodies) => {
    const reader = bind({
      bodies: current, first, slack: 0,
      pairs: [{ pair, statement: null, rank: 0, ...(a && { selected: { a } }) }],
    });
    return acceptStaged(reader.read(places, 1))[0]!.distance;
  };
  assert.equal(read(bodies), 0.25);
  assert.equal(read(bodies, prepare([ball(0.125)])), 0.375);
  assert.equal(read(bodies, prepare([ball(0.0625)])), 0.4375);
  assert.equal(read(bodies), 0.25);
  const raised = { ...plate, transform: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.125 } } };
  assert.equal(read(prepare([ball(0.25), raised])), 0.125);
});
