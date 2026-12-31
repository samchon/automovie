import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";

function block(x: number): IAutoMovieResolvedRig {
  return acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: createBlockRig({ id: "bar", half: { x, y: 0.125, z: 0.125 }, mass: 1, sites: [] }),
  }));
}

test.each([4, 8])("joining %i retained rigs never prepares their shapes, even after an edit and undo", (count) => {
  const small = block(0.125);
  const wide = block(0.5);
  // A changed declaration can retain the earlier digest. Reference equality alone permits reuse here.
  const broken: IAutoMovieResolvedRig = {
    ...small,
    rig: { ...small.rig, links: small.rig.links.map((link) => ({
      ...link,
      solids: [...link.solids, {
        kind: "mesh", id: "plate", material: "wood", closed: false, transform: TRIAL_ORIGIN,
        positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0), indices: Uint32Array.of(0, 1, 7),
      }],
    })) },
  };
  const prepare = vi.spyOn(AutoMoviePhysicsClearancePreparing, "prepare");
  try {
    const retained = new Map([small, wide, broken].map((rig) =>
      [rig, AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rig] })] as const,
    ));
    assert.equal(prepare.mock.calls.length, retained.size);
    const costs: number[] = [];
    for (const edited of [small, wide, broken, small]) {
      const rigs = Array.from({ length: count }, (_, index) =>
        index === 1 || index === count - 1 ? edited : small,
      );
      prepare.mockClear();
      const fresh = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: rigs.map((rig) => structuredClone(rig)) });
      assert.equal(prepare.mock.calls.length, count);
      assert.equal(fresh.success, edited !== broken);
      if (!fresh.success) assert.deepEqual(fresh.errors.map(({ segments }) => segments[1]), [1, count - 1]);

      const parts = rigs.map((rig) => retained.get(rig)!);
      const bodies = AutoMoviePhysicsClearancePreparing.join({ parts: parts.map(({ value }) => value.bodies) });
      prepare.mockClear();
      let reads = 0;
      const joined = AutoMovieKinematicsClearanceMeasuring.join({
        parts: parts.map((part) => ({ ...part, get value() { ++reads; return part.value; } })),
        bodies,
      });
      assert.equal(prepare.mock.calls.length, 0);
      assert.equal(reads, count);
      assert.equal(joined.value.bodies, bodies);
      assert.deepEqual(joined, fresh);
      for (const [index, part] of parts.entries()) assert.equal(joined.value.rules[index], part.value.rules[0]);

      const direct = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
      assert.deepEqual(direct, fresh);
      costs.push(prepare.mock.calls.length);
    }
    assert.deepEqual(costs, [1, 2, 2, 1]);
  } finally {
    prepare.mockRestore();
  }
});
