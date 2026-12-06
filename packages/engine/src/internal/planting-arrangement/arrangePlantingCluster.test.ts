import type {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingCluster,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { arrangePlantingCluster } from "./arrangePlantingCluster";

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
    attempts: 2,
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

test("rejects every slot that stays crowded through its attempts", () => {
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

test("bounds nothing for an empty cluster", () => {
  const arrangement: IAutoMoviePlantingArrangement = arrangePlantingCluster(
    bed({ count: 0 }),
  );
  assert.deepEqual(arrangement.placements, []);
  assert.equal(arrangement.bounds, null);
});
