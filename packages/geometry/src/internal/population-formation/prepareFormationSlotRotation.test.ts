import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { watchSurface } from "../test/population/watchSurface";
import { prepareFormationSlotRotation } from "./prepareFormationSlotRotation";

const SLOPE: number = (20 * Math.PI) / 180;

/** Ground that climbs 20 degrees along +X, for x from 0 through 10. */
const HILL: IAutoMovieWorldSurface = {
  id: "hill",
  polygon: [{ x: 0, z: -5 }, { x: 10, z: -5 }, { x: 10, z: 5 }, { x: 0, z: 5 }],
  height: { kind: "plane", originHeight: 0, slopeX: Math.tan(SLOPE), slopeZ: 0 },
  walkable: true,
};

function near(actual: IAutoMovieVector3, x: number, y: number, z: number): boolean {
  return Math.hypot(actual.x - x, actual.y - y, actual.z - z) < 1e-6;
}

describe("prepareFormationSlotRotation", (): void => {
  test("sets a car square to a slope of 20 degrees and keeps it heading uphill", (): void => {
    const rotation: IAutoMovieQuaternion = prepareFormationSlotRotation({
      facingDeg: 90,
      lean: 1,
      ground: [HILL],
    })({ x: 3, z: 0 });
    const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const front: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    assert.ok(near(up, -Math.sin(SLOPE), Math.cos(SLOPE), 0), JSON.stringify(up));
    assert.ok(near(front, Math.cos(SLOPE), Math.sin(SLOPE), 0), JSON.stringify(front));
  });

  test("leaves a member upright without a lean, over no ground and on none", (): void => {
    const upright: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    for (const [formation, x] of [
      [{ facingDeg: 90, ground: [HILL] }, 3],
      [{ facingDeg: 90, lean: 1, ground: [HILL] }, 20],
      [{ facingDeg: 90, lean: 1 }, 3],
    ] as const) {
      const { y, w, ...level }: IAutoMovieQuaternion = prepareFormationSlotRotation(formation)({ x, z: 0 });
      assert.deepEqual(level, { x: 0, z: 0 });
      assert.ok(Math.abs(y - upright.y) < 1e-14 && Math.abs(w - upright.w) < 1e-14);
    }
  });

  test("rolls by the slope that lies across its heading, and by the share of its lean", (): void => {
    // The ground climbs 45 degrees to the right, so its normal is (-1, 1, 0) / √2.
    const steep: IAutoMovieWorldSurface = { ...HILL, height: { kind: "plane", originHeight: 0, slopeX: 1, slopeZ: 0 } };
    const at = (lean: number): IAutoMovieQuaternion =>
      prepareFormationSlotRotation({ facingDeg: 0, lean, ground: [steep] })({ x: 3, z: 0 });
    const roll = (angle: number): IAutoMovieQuaternion =>
      ({ x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) });
    assert.ok(qclose(at(1), roll(Math.PI / 4), 1e-12));
    // Half of the way between (0, 1, 0) and the normal bisects the two unit vectors.
    assert.ok(qclose(at(0.5), roll(Math.PI / 8), 1e-12));
  });

  test("builds the ground once for all members, and not where it can turn none", (): void => {
    let reads: number = 0;
    const watch = (surface: IAutoMovieWorldSurface): IAutoMovieWorldSurface =>
      watchSurface(surface, (): void => void ++reads);
    const flat: IAutoMovieWorldSurface = { ...HILL, height: { kind: "constant", value: 2 } };
    for (const formation of [
      { facingDeg: 90, lean: 1, ground: [watch(flat)] },
      { facingDeg: 90, ground: [watch(HILL)] },
    ])
      prepareFormationSlotRotation(formation)({ x: 3, z: 0 });
    assert.equal(reads, 0);

    const formation = { facingDeg: 30, lean: 0.7, ground: [watch(HILL)] };
    prepareFormationSlotRotation(formation);
    const build: number = reads;
    assert.ok(build > 0);
    for (const count of [8, 16]) {
      const points = Array.from({ length: count }, (_, i) => ({ x: (10 * (i + 0.5)) / count, z: 0 }));
      reads = 0;
      const apart = points.map((point) => prepareFormationSlotRotation(formation)(point));
      assert.equal(reads, count * build);
      reads = 0;
      const rotate = prepareFormationSlotRotation(formation);
      const together = points.map(rotate);
      assert.equal(reads, build);
      assert.deepEqual(together, apart);
    }
  });

  test("gives each member a rotation of its own", (): void => {
    const rotate = prepareFormationSlotRotation({ facingDeg: 90 });
    const first: IAutoMovieQuaternion = rotate({ x: 0, z: 0 });
    const copy: IAutoMovieQuaternion = { ...first };
    first.w = 0;
    assert.deepEqual(rotate({ x: 0, z: 0 }), copy);
  });
});
