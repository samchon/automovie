import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const HOOK: AutoMovieArchetypeQuadrupedEquipment.IHook = {
  radius: 0.01,
  opening: 0.06,
  depth: 0.08,
};
const YOKE: AutoMovieArchetypeQuadrupedEquipment.IYoke = {
  width: 0.8,
  radius: 0.04,
  neckAt: 0.3,
  clearance: 0.01,
  hook: HOOK,
};
const PACK: AutoMovieArchetypeQuadrupedEquipment.IPack = {
  length: 0.5,
  width: 0.3,
  thickness: 0.06,
  railRadius: 0.02,
  clearance: 0.005,
  hook: HOOK,
};

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());
const ox = (equipment: AutoMovieArchetypeQuadrupedEquipment.IParams) =>
  compiler.model.compile(AutoMovieArchetypeOx.create({
    ...AutoMovieArchetypeOx.REFERENCE, mass: 450, equipment,
  }));

describe("an ox's yoke and pack", (): void => {
  test("adds the yoke's hitch and the pack's load hooks, and nothing unnamed", (): void => {
    const bare = requireArchetypeFixture(ox({})).model;
    const model = requireArchetypeFixture(ox({ yoke: YOKE, pack: PACK })).model;
    for (const id of ["hitch", "leftLoad", "rightLoad"] as const) {
      assert.ok(model.affordances.some((each) => each.id === id), id);
      assert.ok(!bare.affordances.some((each) => each.id === id), id);
    }
    const at = (id: string) => {
      const part = model.parts.find((each) => each.id === id);
      assert.ok(part?.transform, id);
      return part.transform.translation;
    };
    const beam = at("yoke-beam");
    assert.ok(Math.abs(beam.x) <= 1e-12);
    const [left, right] = [at("pack-left-pad"), at("pack-right-pad")];
    assert.ok(left.x > 0);
    assert.ok(Math.abs(left.x + right.x) <= 1e-12);
    assert.ok(Math.abs(left.y - right.y) <= 1e-12);
    assert.ok(at("pack-left-rail").y > left.y);
    for (const id of ["pack-bridge--1", "pack-bridge-1"])
      assert.ok(at(id).y > at("pack-left-rail").y - PACK.railRadius, id);
  });

  test("reports a yoke the neck cannot carry, naming the field", (): void => {
    for (const [yoke, field] of [
      [{ ...YOKE, width: 0.05 }, "width"],
      [{ ...YOKE, neckAt: 100 }, "neckAt"],
      // The beam's rear edge would pass behind the neck root.
      [{ ...YOKE, neckAt: 0.02 }, "neckAt"],
      [{ ...YOKE, hook: { ...HOOK, radius: 0.05 } }, "hook.radius"],
      [{ ...YOKE, width: 0 }, "width"],
      [{ ...YOKE, clearance: -1e-9 }, "clearance"],
    ] as const) {
      const result = ox({ yoke });
      const faults = requireDrawnFaults(result, field);
      assert.ok(
        faults.some(({ segments }) => segments.at(-1) === `yoke.${field}`),
        `${field}: ${faults.map(({ path }) => path)}`,
      );
    }
  });

  test("carries a yoke down to the least neck place its fault states", (): void => {
    const behind = ox({ yoke: { ...YOKE, neckAt: 0.02 } });
    const behindFaults = requireDrawnFaults(behind);
    const range = behindFaults.find(({ segments }) =>
      segments.at(-1) === "yoke.neckAt",
    )?.feasible;
    assert.ok(range?.kind === "range" && range.minimum !== null);
    const least: number = range.minimum;
    assert.equal(
      ox({ yoke: { ...YOKE, neckAt: least + 1e-6 } }).success,
      true,
    );
    const short = ox({ yoke: { ...YOKE, neckAt: least - 1e-6 } });
    const shortFaults = requireDrawnFaults(short);
    assert.deepEqual(
      shortFaults.map(({ segments }) => segments.at(-1)),
      ["yoke.neckAt"],
    );
  });

  test("carries a pack up to the greatest width its one fault states", (): void => {
    const wide = ox({ pack: { ...PACK, width: 10 } });
    const wideFaults = requireDrawnFaults(wide);
    assert.deepEqual(
      wideFaults.map(({ segments }) => segments.at(-1)),
      ["pack.width"],
    );
    const range = wideFaults[0]!.feasible;
    assert.ok(range?.kind === "range" && range.maximum !== null);
    const most: number = range.maximum;
    assert.equal(ox({ pack: { ...PACK, width: most - 1e-6 } }).success, true);
    const over = ox({ pack: { ...PACK, width: most + 1e-6 } });
    const overFaults = requireDrawnFaults(over);
    assert.deepEqual(
      overFaults.map(({ segments }) => segments.at(-1)),
      ["pack.width"],
    );
  });

  test("reports a pack the barrel cannot carry, naming the field", (): void => {
    for (const [pack, field] of [
      [{ ...PACK, width: 10 }, "width"],
      [{ ...PACK, length: 10 }, "length"],
      // Longer than the barrel holds between the neck and the hindquarters.
      [{ ...PACK, length: 0.6 }, "length"],
      [{ ...PACK, railRadius: 0.031 }, "railRadius"],
      [{ ...PACK, hook: { ...HOOK, opening: 0.57 } }, "hook.opening"],
      [{ ...PACK, thickness: 0 }, "thickness"],
    ] as const) {
      const result = ox({ pack });
      const faults = requireDrawnFaults(result, field);
      assert.ok(
        faults.some(({ segments }) => segments.at(-1) === `pack.${field}`),
        `${field}: ${faults.map(({ path }) => path)}`,
      );
    }
  });

  test("moves the head forward when rig.neck is longer", (): void => {
    const base = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeOx.create({
          ...AutoMovieArchetypeOx.REFERENCE,
          mass: 450,
        }),
      ),
    ).model;
    const longer = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeOx.create({
          ...AutoMovieArchetypeOx.REFERENCE,
          mass: 450,
          rig: {
            ...AutoMovieArchetypeOx.REFERENCE.rig,
            neck: AutoMovieArchetypeOx.REFERENCE.rig.neck + 0.05,
          },
        }),
      ),
    ).model;
    const pollOf = (model: typeof base) => {
      const site = model.affordances.find(({ id }) => id === "poll");
      assert.ok(site);
      return site.frame.translation;
    };
    assert.ok(pollOf(longer).z > pollOf(base).z + 0.02);
  });
});
