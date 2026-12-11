import assert from "node:assert/strict";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { test } from "vitest";
import type { IAutoMovieEnvironmentContribution, IAutoMovieEnvironmentModule } from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";
import { isArchetypeError } from "../seeded-parameters/isArchetypeError";
import { createCafeKit } from "./createCafeKit";
import { measureFurnishRoom } from "./measureFurnishRoom";
import { overlapsFurnishingRect } from "./overlapsFurnishingRect";

const context = (seed: number | undefined): IAutoMovieEnvironmentModule.IContext => ({
  id: "cafe",
  seed,
  frame: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  anchor: (id: string) => {
    throw new Error(`no anchor ${id}`);
  },
});

/** A role's room-frame XZ rectangle; `turned` reads a piece standing at heading 180. */
function rect(result: IAutoMovieEnvironmentContribution, role: string, turned = false): IFurnishingRectRect {
  const model = result.models?.find((m) => m.id === `cafe/${role}`);
  const at = result.anchors?.[role]?.translation;
  assert.ok(model && at, role);
  const { min, max } = measureFurnishRoom(model);
  return turned
    ? { minX: at.x - max.x, maxX: at.x - min.x, minZ: at.z - max.z, maxZ: at.z - min.z }
    : { minX: at.x + min.x, maxX: at.x + max.x, minZ: at.z + min.z, maxZ: at.z + max.z };
}

const close = (a: number, b: number): void => assert.ok(Math.abs(a - b) <= 1e-12, `${a} is not ${b}`);

test("centres the counter on the -z wall and sets each chair's front against its table's edge", (): void => {
  for (const seed of [undefined, 5]) {
    const result = requireArchetypeFixture(createCafeKit({ room: { width: 9, depth: 8 }, tables: 2 })(context(seed)));
    const counter = rect(result, "counter");
    close(counter.minX + counter.maxX, 0);
    close(counter.minZ, -4);
    for (const table of ["table-1", "table-2"]) {
      const board = rect(result, table);
      // The near chair faces -Z from the table's +Z edge, the far chair +Z from its -Z edge.
      close(rect(result, `${table}/chair-near`, true).minZ, board.maxZ);
      close(rect(result, `${table}/chair-far`).maxZ, board.minZ);
    }
  }
});

test("keeps every dining group out of the counter's approach, an aisle deep", (): void => {
  const aisle = 1.2;
  const result = requireArchetypeFixture(createCafeKit({ room: { width: 9, depth: 8 }, aisle, tables: 4 })(context(undefined)));
  const counter = rect(result, "counter");
  const width: number = Math.max(counter.maxX - counter.minX, aisle);
  const approach: IFurnishingRectRect = { minX: -width / 2, maxX: width / 2, minZ: counter.maxZ, maxZ: counter.maxZ + aisle };
  for (let i = 1; i <= 4; ++i)
    for (const [role, turned] of [[`table-${i}`, false], [`table-${i}/chair-near`, true], [`table-${i}/chair-far`, false]] satisfies [string, boolean][])
      assert.equal(overlapsFurnishingRect(rect(result, role, turned), approach), false, role);
});

test("refuses more tables than the room holds", (): void => {
  assert.throws(() => createCafeKit({ room: { width: 4, depth: 4 }, tables: 30 })(context(undefined)), {
    domain: "archetype",
    axis: "tables",
    value: 30,
  });
});

test("gives the table count that fits, which furnishes", (): void => {
  const cafe = (tables: number): IAutoMovieEnvironmentContribution => requireArchetypeFixture(createCafeKit({ room: { width: 8, depth: 7 }, tables })(context(undefined)));
  let fits: number = 0;
  assert.throws(
    () => cafe(50),
    (error: unknown): boolean => {
      assert.ok(isArchetypeError(error) && error.feasible?.kind === "range");
      fits = error.feasible.maximum ?? 0;
      return fits >= 1;
    },
  );
  assert.throws(
    () => cafe(fits + 1),
    (error: unknown): boolean =>
      isArchetypeError(error) &&
      error.axis === "tables" &&
      error.value === fits + 1 &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum === 1 &&
      error.feasible.maximum === fits,
  );
  assert.ok(cafe(fits).anchors?.[`table-${fits}`] !== undefined);
});
