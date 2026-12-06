import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";
import { conformQuadrupedAttachments } from "./conformQuadrupedAttachments";

// A level barrel along Z; the limb plane x = 0.18 cuts it 0.6 of its
// half-width out, where its half-depth shrinks to 0.25 * 0.8 = 0.2.
const BARREL: IQuadrupedAttachmentsBarrel = {
  from: { x: 0, y: 1, z: -0.5 },
  to: { x: 0, y: 1, z: 0.5 },
  section: { halfWidth: 0.3, halfDepth: 0.25 },
};

const PARENTS = { trunk: BARREL, hindquarters: BARREL };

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

function limbs(points: IAutoMovieVector3[]) {
  return { leftFore: points, rightFore: points, leftHind: points, rightHind: points };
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

describe("conformQuadrupedAttachments", (): void => {
  test("lifts the chain so the inclined terminal cylinder's flat sole rim meets the ground", (): void => {
    // A 0.05 m radius cap tilted 0.6 off level stands 0.03 m on its rim.
    const conformed = conformQuadrupedAttachments(limbs(chain(0.9)), PARENTS, 0.05);
    const source: IAutoMovieVector3[] = chain(0.9);
    for (const limb of ["leftFore", "rightHind"] as const)
      conformed[limb].forEach((point: IAutoMovieVector3, k: number): void => {
        assert.equal(point.x, 0.18);
        assert.equal(point.z, joint(source, k).z);
        assert.ok(near(point.y, joint(source, k).y + 0.21), `${limb} ${k}`);
      });
    // A vertical terminal bar stands on its own end.
    const upright: IAutoMovieVector3[] = chain(0.9);
    upright[4] = { x: 0.18, y: -0.24, z: 0.48 };
    assert.ok(near(joint(conformQuadrupedAttachments(limbs(upright), PARENTS, 0.05).leftFore, 4).y, 0));
  });

  test("pulls a root outside the section onto it, keeping every bar length, the foot and both distal bars", (): void => {
    // Lifted 0.21, the root stands 0.21 above the axis, outside the 0.2 chord.
    const source: IAutoMovieVector3[] = chain(1);
    for (const limb of ["leftFore", "leftHind"] as const) {
      const conformed: readonly IAutoMovieVector3[] = conformQuadrupedAttachments(
        limbs(source),
        PARENTS,
        0.05,
      )[limb];
      const root: IAutoMovieVector3 = joint(conformed, 0);
      assert.equal(root.x, 0.18);
      assert.ok(near(root.y, 1.2) && near(root.z, 0.3), limb);
      for (let k: number = 0; k < 4; ++k)
        assert.ok(near(bar(conformed, k), bar(source, k)), `${limb} bar ${k}`);
      for (const k of [2, 3, 4]) {
        assert.ok(near(joint(conformed, k).y, joint(source, k).y + 0.21), `${limb} ${k}`);
        assert.ok(near(joint(conformed, k).z, joint(source, k).z), `${limb} ${k}`);
      }
    }
  });

  test("refuses a chain that is not four positive coplanar bars and a nonpositive terminal radius", (): void => {
    const pattern = /five joints|four positive coplanar bars/;
    assert.throws(() => conformQuadrupedAttachments(limbs(chain(0.9).slice(1)), PARENTS, 0.05), pattern);
    assert.throws(() => conformQuadrupedAttachments(limbs(chain(0.9)), PARENTS, 0), pattern);
    const repeated: IAutoMovieVector3[] = chain(0.9);
    repeated[1] = { ...joint(repeated, 0) };
    assert.throws(() => conformQuadrupedAttachments(limbs(repeated), PARENTS, 0.05), pattern);
    const bent: IAutoMovieVector3[] = chain(0.9);
    bent[2] = { ...joint(bent, 2), x: 0.19 };
    assert.throws(() => conformQuadrupedAttachments(limbs(bent), PARENTS, 0.05), pattern);
  });

  test("refuses a parent leaving its sagittal plane and a limb plane outside its flank", (): void => {
    assert.throws(
      () =>
        conformQuadrupedAttachments(
          limbs(chain(0.9)),
          { ...PARENTS, trunk: { ...BARREL, to: { ...BARREL.to, x: 0.01 } } },
          0.05,
        ),
      /sagittal plane/,
    );
    const outside: IAutoMovieVector3[] = chain(0.9).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point, x: 0.3 }),
    );
    assert.throws(() => conformQuadrupedAttachments(limbs(outside), PARENTS, 0.05), /positive section/);
  });
});
