import {
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeQuadrupedGait as Gait,
  AutoMovieArchetypeQuadrupedLocomotion as Locomotion,
} from "@automovie/archetypes";
import { AutoMovieEngineMotionTrajectoryPlanner } from "@automovie/engine";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import assert from "node:assert/strict";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Admits gait clocks by their domain rules and samples them between rows.
 *
 * Scenarios:
 *
 * 1. A nonpositive stride, a negative spread, a stance as long as the stride,
 *    speeds that do not increase and limbs out of their order refuse on the
 *    fields that own them.
 * 2. The least positive speed and a signed mass exponent are admitted.
 * 3. A camel pace row and the interpolated walk keep their authored clocks.
 * 4. Partial pair overrides retain each omitted pair's original duration,
 *    survive table admission and reach both public clock readers.
 * 5. Both paths refuse invalid overrides on the pair that owns them.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the clock domain refusals and the retained endpoint, subnormal-speed and signed-exponent inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls table admission, authored camel construction, native timing and the legged planner. Checks field-specific refusals, inclusive speed endpoints, fallback and override duties, and independence from the input map.
 * @evidence contracts/development/testing.md#independent-expectations The native midpoint divides interpolated contact seconds by 1.5. The shared midpoint averages endpoint ratios, yielding 5/16 for the fore and 5/8 for the hind after the overrides.
 */
export function test_archetypes_animals_quadruped_clock_admission(): void {
  const walk: Gait.IGait = {
    rows: [
      { speed: 2, stride: 1, deviation: 0.25, stance: 0.5 },
      { speed: 4, stride: 2, deviation: 0.5, stance: 0.75, hindStance: 1.25 },
    ],
    phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.25, rightHind: 0.75 },
    bob: 0.1,
    nod: { range: 5, timing: "support" },
    fold: { fore: 15, hind: 20 },
    lift: { fore: 0.1, hind: 0.15 },
  };
  const table: Gait.ITable = {
    limbs: Gait.LIMBS,
    order: ["walk"],
    gaits: { walk },
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0.25 },
  };
  function withRow(changes: Partial<IAutoMovieGaitTable.IRow>): Gait.ITable {
    return {
      ...table,
      gaits: {
        walk: {
          ...walk,
          rows: [{ ...walk.rows[0]!, ...changes }, walk.rows[1]!],
        },
      },
    };
  }
  function withExponent(exponent: number): Gait.ITable {
    return {
      ...table,
      order: ["walk", "trot"],
      gaits: {
        walk,
        trot: {
          ...walk,
          rows: [{ speed: 5, stride: 1, deviation: 0.1, stance: 0.5 }],
          change: { type: "mass", speed: 5, mass: 20, exponent },
        },
      },
    };
  }
  for (const [axis, refused] of [
    ["table.gaits.walk.rows[0].stride", withRow({ stride: 0 })],
    ["table.gaits.walk.rows[0].deviation", withRow({ deviation: -0.1 })],
    ["table.gaits.walk.rows[0]", withRow({ stance: 1 })],
    ["table.gaits.walk.rows[0].speed", withRow({ speed: 0 })],
    ["table.limbs", { ...table, limbs: [...Gait.LIMBS].reverse() }],
  ] as const)
    assert.throws(
      () => Locomotion.admit(refused),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
    );
  assert.equal(
    Locomotion.admit(withRow({ speed: Number.MIN_VALUE })).gaits.walk!.rows[0]!
      .speed,
    Number.MIN_VALUE,
  );
  assert.deepEqual(Locomotion.admit(withExponent(-0.25)).gaits.trot!.change, {
    type: "mass",
    speed: 5,
    mass: 20,
    exponent: -0.25,
  });

  const row: Locomotion.IClock = {
    speed: 3,
    stride: 1,
    foreStance: 0.3,
    hindStance: 0.4,
  };
  assert.deepEqual(Locomotion.camel({ pace: [row] }).gaits.pace!.rows[0], {
    speed: 3,
    stride: 1,
    deviation: 0,
    stance: 0.3,
    hindStance: 0.4,
  });

  const species: Gait.ClockSource = {
    archetype: "inspection",
    table: Locomotion.admit(table),
  };
  assert.deepEqual(Gait.range(species, "walk"), { minimum: 2, maximum: 4 });
  assert.equal(Gait.timing(species, "walk", 2).stride, 1);
  assert.equal(Gait.timing(species, "walk", 4).stride, 2);
  assert.deepEqual(Gait.timing(species, "walk", 3, 1), {
    stride: 1.875,
    deviation: 0.375,
    duty: 5 / 12,
    hindDuty: 7 / 12,
  });

  const low = { fore: 0.25 };
  const tableWithStances: Gait.ITable = {
    ...table,
    gaits: {
      walk: {
        ...walk,
        rows: [
          { ...walk.rows[0]!, stances: low },
          { ...walk.rows[1]!, stances: { hind: 1.5 } },
        ],
      },
    },
  };
  const admitted: Gait.ITable = Locomotion.admit(tableWithStances);
  low.fore = 0.125;
  const native: Gait.ITiming = Gait.timing(
    { archetype: "inspection", table: admitted },
    "walk",
    3,
  );
  const tolerance: number = 1e-12;
  assert(nclose(native.duty, 1 / 3, tolerance));
  assert(native.hindDuty !== undefined);
  assert(nclose(native.hindDuty, 2 / 3, tolerance));

  const route = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 24 }],
    cruise: 3,
    startSpeed: 3,
    endSpeed: 3,
  });
  assert(route.success);
  const props = { body: { withers: 1, hip: 0.8 }, trajectory: route.plan };
  low.fore = 0.25;
  const planned = AutoMovieMotionLegged.plan({
    ...props,
    table: tableWithStances,
  });
  assert(planned.success);
  const stride = planned.value.strides[1]!;
  assert.equal(stride.footfalls.length, 4);
  for (const footfall of stride.footfalls)
    assert(
      nclose(
        footfall.duty,
        footfall.effector.endsWith("Fore") ? 5 / 16 : 5 / 8,
        tolerance,
      ),
    );

  for (const [pair, duration] of [
    ["fore", 0],
    ["hind", 1],
    ["fore", Number.NaN],
  ] as const) {
    const invalid: Gait.ITable = withRow({ stances: { [pair]: duration } });
    const axis: string = `table.gaits.walk.rows[0].stances.${pair}`;
    assert.throws(
      () => Locomotion.admit(invalid),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
    );
    const refusal = AutoMovieMotionLegged.plan({ ...props, table: invalid });
    assert(!refusal.success);
    assert.equal(refusal.axis, axis);
  }
}
