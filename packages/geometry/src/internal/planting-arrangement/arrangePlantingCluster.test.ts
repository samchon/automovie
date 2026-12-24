import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
  IAutoMoviePlantingPlacement,
} from "@automovie/interface";

import { plantingCluster } from "../test/render/plantingCluster";
import { arrangePlantingCluster } from "./arrangePlantingCluster";

const seededValue = AutoMovieGeometryMath.seededValue;

/** Three members on a point region with a fixed scale and no yaw jitter. */
function bed(partial: Partial<IAutoMoviePlantingCluster> = {}): IAutoMoviePlantingCluster {
  return {
    id: "bed",
    domain: "shrub",
    count: 3,
    anchor: { x: 1, y: 0.5, z: 2 },
    extent: { x: 0, z: 0 },
    seed: 6,
    minSpacing: 0,
    scale: { min: { x: 2, y: 3, z: 4 }, max: { x: 2, y: 3, z: 4 } },
    yawJitter: 0,
    ...partial,
  };
}

test("places every slot at the anchor of a point region without spacing", () => {
  const arrangement: IAutoMoviePlantingArrangement = arrangePlantingCluster(bed());
  assert.equal(arrangement.cluster, "bed");
  assert.equal(arrangement.domain, "shrub");
  assert.equal(arrangement.rejected, 0);
  assert.deepEqual(
    arrangement.placements.map((placement) => [
      placement.id,
      placement.slot,
      placement.translation,
      placement.scale,
    ]),
    [0, 1, 2].map((slot) => [
      `bed#${slot}`,
      slot,
      { x: 1, y: 0.5, z: 2 },
      { x: 2, y: 3, z: 4 },
    ]),
  );
  for (const { rotation } of arrangement.placements)
    assert.ok(rotation.x === 0 && rotation.y === 0 && rotation.z === 0 && rotation.w === 1);
  assert.deepEqual(arrangement.bounds, {
    min: { x: 1, y: 0.5, z: 2 },
    max: { x: 1, y: 0.5, z: 2 },
  });
});

test("rejects every slot of a point region that is taken", () => {
  const arrangement: IAutoMoviePlantingArrangement = arrangePlantingCluster(
    bed({ minSpacing: 0.5 }),
  );
  assert.equal(arrangement.placements.length, 1);
  assert.equal(arrangement.rejected, 2);
});

test("spreads x and z over the extent from the slot's first attempt", () => {
  // x = anchor.x + (2 s - 1) extent.x, with s drawn from (seed, slot, attempt, salt).
  const [first] = arrangePlantingCluster(
    bed({ count: 1, extent: { x: 4, z: 2 } }),
  ).placements;
  assert.equal(first!.translation.x, 1 + (2 * seededValue(6, 0, 0, 0x706c6378) - 1) * 4);
  assert.equal(first!.translation.z, 2 + (2 * seededValue(6, 0, 0, 0x706c637a) - 1) * 2);
});

/**
 * The smallest horizontal distance between two members, by a sweep over
 * members sorted by x that stops once the x gap alone reaches the best pair.
 */
function closestPair(placements: readonly IAutoMoviePlantingPlacement[]): number {
  const sorted: IAutoMoviePlantingPlacement[] = [...placements].sort((a, b) => a.translation.x - b.translation.x);
  let closest: number = Infinity;
  for (let a: number = 0; a < sorted.length; ++a)
    for (let b: number = a + 1; b < sorted.length && sorted[b]!.translation.x - sorted[a]!.translation.x < closest; ++b)
      closest = Math.min(closest, Math.hypot(sorted[b]!.translation.x - sorted[a]!.translation.x, sorted[b]!.translation.z - sorted[a]!.translation.z));
  return closest;
}

describe("the atrium fern bed", () => {
  const arrangement: IAutoMoviePlantingArrangement = arrangePlantingCluster(plantingCluster());

  test("places every member of an ordinary cluster inside its rectangle on the ground", () => {
    assert.deepEqual([arrangement.placements.length, arrangement.rejected, arrangement.cluster, arrangement.domain], [6, 0, "atrium-bed", "fern"]);
    assert.ok(arrangement.placements.every(({ translation }) => Math.abs(translation.x) <= 2 && Math.abs(translation.z) <= 2 && translation.y === 0));
    assert.notEqual(arrangement.bounds, null);
    assert.ok(arrangement.placements.every((placement, index: number): boolean => placement.slot === index && placement.id === `atrium-bed#${index}`));
  });

  test("keeps members a spacing apart and counts the slots it cannot honour", () => {
    assert.ok(closestPair(arrangement.placements) >= 0.5);
    const tight: IAutoMoviePlantingArrangement = arrangePlantingCluster(plantingCluster({ count: 8, minSpacing: 3 }));
    assert.ok(closestPair(tight.placements) >= 3);
    assert.ok(tight.rejected > 0 && tight.rejected === 8 - tight.placements.length);
    // No rule refuses nothing, even when every member lands on one point.
    const packed: IAutoMoviePlantingArrangement = arrangePlantingCluster(plantingCluster({ count: 12, minSpacing: 0, extent: { x: 0, z: 0 } }));
    assert.deepEqual([packed.placements.length, packed.rejected, closestPair(packed.placements)], [12, 0, 0]);
  });

  test("gives each member a pure unit yaw and three scale axes drawn inside their ranges", () => {
    for (const { rotation, scale } of arrangement.placements) {
      assert.deepEqual([rotation.x, rotation.z], [0, 0]);
      assert.ok(Math.abs(Math.hypot(rotation.y, rotation.w) - 1) <= 1e-12);
      assert.ok(scale.x >= 0.75 && scale.x <= 1.25 && scale.y >= 0.5 && scale.y <= 1.5 && scale.z >= 0.75 && scale.z <= 1.25);
    }
    assert.ok(arrangement.placements.some(({ scale }) => scale.x !== scale.y && scale.y !== scale.z));
    assert.ok(new Set(arrangement.placements.map(({ rotation }) => rotation.y)).size > 1);
  });

  test("is a pure function of the cluster that changes with its seed", () => {
    assert.deepEqual(arrangePlantingCluster(plantingCluster()), arrangement);
    assert.notEqual(arrangePlantingCluster(plantingCluster({ seed: 99 })).placements[0]!.translation.x, arrangement.placements[0]!.translation.x);
  });

  test("spaces and accounts for every slot of a 4,000-member meadow, reproducibly", () => {
    const meadow = (): IAutoMoviePlantingArrangement => arrangePlantingCluster(plantingCluster({ id: "meadow", count: 4_000, extent: { x: 40, z: 40 }, minSpacing: 1 }));
    const crowd: IAutoMoviePlantingArrangement = meadow();
    // Disks thrown at random jam once they cover 0.547 of a plane (Feder 1980).
    // This ground then holds 4,457 of them, so all 4,000 find a place.
    assert.ok(4_000 < (0.547 * 80 * 80) / (Math.PI / 4));
    assert.deepEqual([crowd.placements.length, crowd.rejected], [4_000, 0]);
    assert.ok(closestPair(crowd.placements) >= 1);
    assert.deepEqual(meadow(), crowd);
  });

  test("leaves hardly a gap beside its members when more are asked than fit", () => {
    const full: IAutoMoviePlantingArrangement = arrangePlantingCluster(plantingCluster({ count: 1_000, extent: { x: 5, z: 5 }, minSpacing: 1 }));
    assert.equal(full.placements.length + full.rejected, 1_000);
    assert.ok(closestPair(full.placements) >= 1);
    // A place is open where no member stands within the spacing.
    let open: number = 0;
    for (let i: number = 0; i <= 100; ++i)
      for (let j: number = 0; j <= 100; ++j)
        if (full.placements.every(({ translation: p }) => Math.hypot(p.x + 5 - i / 10, p.z + 5 - j / 10) >= 1)) ++open;
    assert.ok(open <= 101 * 101 / 100, `${open} of 10,201 points are open`);
  });

  test("fills a row that has no depth", () => {
    const row: IAutoMoviePlantingArrangement = arrangePlantingCluster(plantingCluster({ count: 100, extent: { x: 10, z: 0 }, minSpacing: 1 }));
    // Neighbours in a full row stand less than two spacings apart.
    assert.ok(row.placements.length >= 10 && row.placements.length <= 21);
    assert.ok(row.placements.every(({ translation }) => translation.z === 0));
  });
});

test("bounds nothing for an empty cluster", () => {
  const arrangement: IAutoMoviePlantingArrangement = arrangePlantingCluster(
    bed({ count: 0 }),
  );
  assert.deepEqual(arrangement.placements, []);
  assert.equal(arrangement.bounds, null);
});
