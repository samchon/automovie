import assert from "node:assert/strict";
import { test } from "vitest";

import { CAR_WHEEL_STATIONS } from "../road-vehicle-geometry/CAR_WHEEL_STATIONS";
import { carSteeringRows } from "../road-vehicle-geometry/carSteeringRows";
import { carWheelCentre } from "../road-vehicle-geometry/carWheelCentre";
import { carWheelOffset } from "../road-vehicle-geometry/carWheelOffset";
import { drawCarArchetype } from "../road-vehicle-geometry/drawCarArchetype";
import { matchesCarInput } from "../road-vehicle-geometry/matchesCarInput";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { TABLE_KINDS } from "../table-geometry/TABLE_KINDS";
import { drawTableArchetype } from "../table-geometry/drawTableArchetype";
import { matchesTableInput } from "../table-geometry/matchesTableInput";
import { readTableMass } from "../table-geometry/readTableMass";
import type { ITableDraw } from "../table-geometry/ITableDraw";
import type { ITableTopFace } from "../table-geometry/ITableTopFace";
import { selectTableTopFace } from "../table-geometry/selectTableTopFace";
import { tableSolidSources } from "../table-geometry/tableSolidSources";
import { tableMassLayout } from "../table-geometry/tableMassLayout";

/** Compare actual property accesses, including optional fields absent from this draw. */
function reads<T extends object>(input: T, run: (observed: T) => unknown): Set<string> {
  const result: Set<string> = new Set<string>();
  run(new Proxy(input, {
    get(target, key, receiver): unknown {
      if (typeof key === "string") result.add(key);
      return Reflect.get(target, key, receiver);
    },
  }));
  return result;
}

test("the table guards cover each measured solid input and the complete tensor", (): void => {
  function top(d: ITableDraw): ITableTopFace {
    return requireArchetypeFixture(selectTableTopFace(d, tableSolidSources(d.kind)));
  }
  for (const kind of TABLE_KINDS) {
    const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind }, 42));
    assert.deepEqual(
      reads(table, (d) => tableMassLayout(top(d))),
      reads(table, (d) => matchesTableInput("layout", d, table)),
    );
    assert.deepEqual(
      reads(table, (d) => readTableMass({ table: d }, top(d)).properties()),
      reads(table, (d) => matchesTableInput("properties", d, table)),
    );
  }
});

test("wheel guards cover the signed offset, centre and steering law independently", (): void => {
  for (const kind of ["sedan", "hatchback", "pickup", "van"] as const) {
    const { d } = requireArchetypeFixture(drawCarArchetype({ kind }, 42));
    for (const station of CAR_WHEEL_STATIONS) {
      assert.deepEqual(
        reads(d, (input) => carWheelOffset(input, station)),
        reads(d, (input) => matchesCarInput("track", input, d)),
      );
      assert.deepEqual(
        reads(d, (input) => carWheelCentre(input, station)),
        reads(d, (input) => matchesCarInput("centre", input, d)),
      );
      if (station.steer !== null)
        assert.deepEqual(
          reads(d, (input) => carSteeringRows(input, carWheelOffset(input, station))),
          reads(d, (input) => matchesCarInput("steering", input, d)),
        );
    }
  }
});

test("independent guards preserve signed inputs and do not retain prior draws", (): void => {
  const table: ITableDraw = requireArchetypeFixture(drawTableArchetype({ kind: "dining" }, 42));
  const changed: ITableDraw = { ...table, mass: table.mass + 1 };
  assert.ok(matchesTableInput("layout", table, changed));
  assert.ok(!matchesTableInput("properties", table, changed));
  assert.ok(matchesTableInput("properties", changed, { ...changed }));
  assert.ok(!matchesTableInput("layout", { ...table, depth: 0 }, { ...table, depth: -0 }));
  assert.ok(!matchesCarInput("track", { width: 0 }, { width: -0 }));
  assert.ok(!matchesCarInput("centre", { wheelDiameter: 0 }, { wheelDiameter: -0 }));
  assert.ok(!matchesCarInput("steering", { lockTurns: 0 }, { lockTurns: -0 }));
});
