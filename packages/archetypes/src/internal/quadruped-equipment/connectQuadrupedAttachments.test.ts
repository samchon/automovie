import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { connectQuadrupedAttachments } from "./connectQuadrupedAttachments";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";

// A level barrel along Z; the limb plane x = 0.18 cuts it 0.6 of its
// half-width out, where its half-depth shrinks to 0.25 * 0.8 = 0.2.
const BARREL: IQuadrupedAttachmentsBarrel = {
  from: { x: 0, y: 1, z: -0.5 },
  to: { x: 0, y: 1, z: 0.5 },
  section: { halfWidth: 0.3, halfDepth: 0.25 },
};

// Below the root: bars of 0.3, then 0.3 inclined (0.24 down, 0.18 forward),
// 0.3 straight down, and a terminal 0.3 inclined (0, -0.8, 0.6).
function chain(top: number): IAutoMovieVector3[] {
  return [
    { x: 0.18, y: top, z: 0.3 },
    { x: 0.18, y: 0.6, z: 0.3 },
    { x: 0.18, y: 0.36, z: 0.48 },
    { x: 0.18, y: 0.06, z: 0.48 },
    { x: 0.18, y: -0.18, z: 0.66 },
  ];
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-12;
}

function joint(points: readonly IAutoMovieVector3[], k: number): IAutoMovieVector3 {
  const point: IAutoMovieVector3 | undefined = points[k];
  assert.ok(point !== undefined, `joint ${k} is laid`);
  return point;
}

function bar(points: readonly IAutoMovieVector3[], k: number): number {
  const a: IAutoMovieVector3 = joint(points, k);
  const b: IAutoMovieVector3 = joint(points, k + 1);
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

describe("connectQuadrupedAttachments", (): void => {
  test("lifts the chain so the inclined terminal cylinder's flat sole rim meets the ground", (): void => {
    // A 0.05 m radius cap tilted 0.6 off level stands 0.03 m on its rim.
    const source: IAutoMovieVector3[] = chain(0.9);
    connectQuadrupedAttachments(source, BARREL, true, 0.05).forEach((point: IAutoMovieVector3, k: number): void => {
      assert.equal(point.x, 0.18);
      assert.equal(point.z, joint(source, k).z);
      assert.ok(near(point.y, joint(source, k).y + 0.21), `${k}`);
    });
    // A vertical terminal bar stands on its own end.
    const upright: IAutoMovieVector3[] = chain(0.9);
    upright[4] = { x: 0.18, y: -0.24, z: 0.48 };
    assert.ok(near(joint(connectQuadrupedAttachments(upright, BARREL, true, 0.05), 4).y, 0));
  });

  test("pulls a root outside the section onto it, keeping every bar length, the foot and both distal bars", (): void => {
    // Lifted 0.21, the root stands 0.21 above the axis, outside the 0.2 chord.
    const source: IAutoMovieVector3[] = chain(1);
    for (const fore of [true, false]) {
      const connected: readonly IAutoMovieVector3[] = connectQuadrupedAttachments(source, BARREL, fore, 0.05);
      const root: IAutoMovieVector3 = joint(connected, 0);
      assert.equal(root.x, 0.18);
      assert.ok(near(root.y, 1.2) && near(root.z, 0.3), String(fore));
      for (let k: number = 0; k < 4; ++k)
        assert.ok(near(bar(connected, k), bar(source, k)), `${fore} bar ${k}`);
      for (const k of [2, 3, 4]) {
        assert.ok(near(joint(connected, k).y, joint(source, k).y + 0.21), `${fore} ${k}`);
        assert.ok(near(joint(connected, k).z, joint(source, k).z), `${fore} ${k}`);
      }
    }
  });

  test("refuses a chain that is not four positive coplanar bars and a nonpositive terminal radius", (): void => {
    const pattern = /five joints|four positive coplanar bars/;
    assert.throws(() => connectQuadrupedAttachments(chain(0.9).slice(1), BARREL, true, 0.05), pattern);
    assert.throws(() => connectQuadrupedAttachments(chain(0.9), BARREL, true, 0), pattern);
    const repeated: IAutoMovieVector3[] = chain(0.9);
    repeated[1] = { ...joint(repeated, 0) };
    assert.throws(() => connectQuadrupedAttachments(repeated, BARREL, true, 0.05), pattern);
    const bent: IAutoMovieVector3[] = chain(0.9);
    bent[2] = { ...joint(bent, 2), x: 0.19 };
    assert.throws(() => connectQuadrupedAttachments(bent, BARREL, true, 0.05), pattern);
  });

  test("refuses a parent leaving its sagittal plane and a limb plane outside its flank", (): void => {
    assert.throws(
      () => connectQuadrupedAttachments(chain(0.9), { ...BARREL, to: { ...BARREL.to, x: 0.01 } }, true, 0.05),
      /sagittal plane/,
    );
    const outside: IAutoMovieVector3[] = chain(0.9).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point, x: 0.3 }),
    );
    assert.throws(() => connectQuadrupedAttachments(outside, BARREL, true, 0.05), /positive section/);
  });
});
