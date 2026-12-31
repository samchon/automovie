import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationMotionState, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { watchMath } from "../test/watchMath";
import { preparePlaceFormationSlot } from "./preparePlaceFormationSlot";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-14;

function unit(facingOffsetDeg: number): IAutoMovieFormationMotionState {
  return { translation: { x: 1, y: 0, z: 0 }, facingOffsetDeg, spacingScale: { lateral: 1, depth: 1 } };
}

describe("preparePlaceFormationSlot", () => {
  const anchor = { x: 0, y: 0, z: 0 };

  test("moves the designed position with the unit and adds the member's offset", () => {
    const { rotation, ...placed } = preparePlaceFormationSlot(anchor, 0)(unit(0))({
      position: { x: 2, y: 0, z: 3 },
      facingDeg: 10,
      member: { present: true, offset: { x: 0, y: 0.5, z: 1 }, facingOffsetDeg: 5 },
    });
    assert.deepEqual(placed, { present: true, position: { x: 3, y: 0.5, z: 4 }, facingDeg: 15 });
    // 10 degrees of its own rest and 5 of its cue turn it by 15 in all.
    const half: number = (7.5 * Math.PI) / 180;
    assert.ok(close(rotation.y, Math.sin(half)) && close(rotation.w, Math.cos(half)), JSON.stringify(rotation));
  });

  test("carries a member with a rolling deck and lets it fall on its face there", (): void => {
    // A quarter roll about +Z takes +X to +Y and +Y to -X.
    const roll = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const place = preparePlaceFormationSlot({ x: 0, y: 5, z: 0 }, 0)({ ...unit(0), tilt: roll });
    const standing = place({
      position: { x: 2, y: 5, z: 3 },
      facingDeg: 0,
      member: { present: true, offset: { x: 1, y: 0, z: 0 }, facingOffsetDeg: 0 },
    });
    const { x, y, z }: IAutoMovieVector3 = standing.position;
    assert.ok(close(x, 1) && close(y, 8) && close(z, 3), JSON.stringify(standing));
    const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(standing.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(close(up.x, -1) && close(up.y, 0) && close(up.z, 0), JSON.stringify(up));

    // A quarter turn about its own +X lays its head where its front was.
    const fallen = place({
      position: { x: 2, y: 5, z: 3 },
      facingDeg: 0,
      member: {
        present: true,
        offset: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        tilt: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    });
    const head: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(fallen.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(close(head.x, 0) && close(head.y, 0) && close(head.z, 1), JSON.stringify(head));
  });

  test("turns the member's offset with the unit's facing", () => {
    // Under a 90-degree unit turn the member's forward step (+Z) points along +X.
    const placed = preparePlaceFormationSlot(anchor, 0)(unit(90))({
      position: { x: 0, y: 0, z: 0 },
      facingDeg: 0,
      member: { present: false, offset: { x: 0, y: 0, z: 1 }, facingOffsetDeg: 0 },
    });
    assert.equal(placed.present, false);
    assert.ok(close(placed.position.x, 2) && close(placed.position.z, 0), JSON.stringify(placed));
    assert.equal(placed.facingDeg, 90);
  });

  test("turns the unit once for all of its members", () => {
    // Above 45 degrees a frame reduces its angle once for both values, and a yaw reduces half
    // of it for the sine and again for the cosine.
    const [FRAME, YAW]: readonly [number, number] = [1, 2];
    const units: IAutoMovieFormationMotionState[] = [unit(100), { ...unit(110), tilt: { x: 0, y: 0, z: 0.6, w: 0.8 } }];
    const standing = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    for (const count of [8, 16])
      for (const rotation of [undefined, standing]) {
        const members = Array.from({ length: count }, (_, i) => ({
          position: { x: i, y: 0.5, z: -i },
          facingDeg: 100 + i,
          ...(rotation !== undefined && { rotation }),
          member: { present: true, offset: { x: 0, y: 0, z: i }, facingOffsetDeg: 120 },
        }));
        // A member that states its rotation turns by its own cue alone.
        const own: number = (rotation === undefined ? 2 : 1) * YAW * count * units.length;
        const together: unknown[] = [];
        const apart: unknown[] = [];
        const reductions: number = watchMath("trunc", (): void => {
          const place = preparePlaceFormationSlot(anchor, 0);
          for (const state of units) {
            const at = place(state);
            for (const member of members) together.push(at(member));
          }
        }).length;
        const control: number = watchMath("trunc", (): void => {
          for (const state of units)
            for (const member of members) apart.push(preparePlaceFormationSlot(anchor, 0)(state)(member));
        }).length;
        const bound: number = (FRAME + YAW) * units.length + own;
        assert.ok(reductions > 0 && reductions <= bound, `${reductions} reductions`);
        assert.ok(control > bound, `${control} reductions`);
        assert.deepEqual(together, apart);
      }
  });
});
