import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelBlade,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IModelBladeStance } from "./IModelBladeStance";
import { prepareModelBlade } from "./prepareModelBlade";

const LEAF: IAutoMovieModelBlade = {
  length: 0.1,
  widths: [
    { at: 0, width: 0 },
    { at: 0.5, width: 0.04 },
    { at: 1, width: 0 },
  ],
  bend: 0,
  rows: 8,
};

function draw(
  more: Partial<IAutoMovieModelBlade> = {},
  stance: Partial<IModelBladeStance> = {},
) {
  const blade: IAutoMovieModelBlade = { ...LEAF, ...more };
  const out = {
    positions: [] as number[],
    normals: [] as number[],
    uvs: [] as number[],
    indices: [] as number[],
  };
  const prepared = prepareModelBlade(blade);
  prepared.write(out, {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    size: 1,
    bend: blade.bend,
    ...stance,
  });
  const at = (from: readonly number[], i: number): IAutoMovieVector3 => ({
    x: from[3 * i]!,
    y: from[3 * i + 1]!,
    z: from[3 * i + 2]!,
  });
  const midrib: number[] = out.uvs.flatMap((u, i) => (i % 2 === 0 && u === 0.5 ? [i / 2] : []));
  return { ...out, prepared, at, midrib };
}

const less = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
  x: a.x - b.x,
  y: a.y - b.y,
  z: a.z - b.z,
});
const size = ({ x, y, z }: IAutoMovieVector3): number => Math.hypot(x, y, z);

describe("prepareModelBlade", () => {
  it("keeps the midrib's length at any bend and turns its tip by the bend", () => {
    for (const bend of [0, 30, -75, 180, 400]) {
      const { positions, midrib, at } = draw({ bend, rows: 400 });
      let run: number = 0;
      for (let i: number = 1; i < midrib.length; ++i)
        run += size(less(at(positions, midrib[i]!), at(positions, midrib[i - 1]!)));
      // Chords of an arc of the blade's length, each of 1/400 of the bend.
      const step: number = (bend * Math.PI) / 180 / 400 / 2;
      const chords: number = step === 0 ? 0.1 : (0.1 * Math.sin(step)) / step;
      assert.ok(nclose(run, chords, 1e-12), `${bend}: ${run}`);
      const tip = less(at(positions, midrib.at(-1)!), at(positions, midrib.at(-2)!));
      const turned: number = (Math.atan2(-tip.z, tip.y) * 180) / Math.PI;
      const apart: number = (((turned - bend) % 360) + 540) % 360 - 180;
      assert.ok(Math.abs(apart) <= Math.abs(bend) / 400 + 1e-9, `${bend}: ${turned}`);
    }
  });

  it("bends away from the upper face and lies flat without bend or cup", () => {
    const flat = draw();
    for (let i: number = 2; i < flat.positions.length; i += 3) {
      assert.equal(flat.positions[i], 0);
      assert.equal(flat.normals[i], 1);
    }
    const bent = draw({ bend: 60 });
    assert.ok(bent.at(bent.positions, bent.midrib.at(-1)!).z < 0);
  });

  it("gives the normals of the surface it draws, whatever bends it", () => {
    for (const shape of [
      { bend: 50 },
      { bend: 0, cup: 12 },
      { bend: 0, twist: 70 },
      { bend: -40, cup: 9, twist: 35 },
    ]) {
      // Even widths and fine rows, so differences between corners are tangents.
      const fine = draw({
        ...shape,
        rows: 2000,
        widths: [
          { at: 0, width: 0.02 },
          { at: 1, width: 0.02 },
        ],
      });
      for (const row of [1, 700, 1999])
        for (const side of [0, 1, 2]) {
          const i: number = 3 * row + side;
          const normal = fine.at(fine.normals, i);
          assert.ok(nclose(size(normal), 1, 1e-12));
          const along = less(fine.at(fine.positions, i + 3), fine.at(fine.positions, i - 3));
          const slope: number =
            (along.x * normal.x + along.y * normal.y + along.z * normal.z) / size(along);
          assert.ok(Math.abs(slope) < 1e-6, `${JSON.stringify(shape)} ${slope}`);
        }
      // At the midrib the chord between the edges is square to the normal.
      const across = less(fine.at(fine.positions, 3 * 700 + 2), fine.at(fine.positions, 3 * 700));
      const middle = fine.at(fine.normals, 3 * 700 + 1);
      assert.ok(
        Math.abs(across.x * middle.x + across.y * middle.y + across.z * middle.z) < 1e-12,
      );
    }
  });

  it("faces its triangles as its normals and gives them its area", () => {
    const { positions, normals, indices, prepared, at } = draw({ rows: 7, bend: 40, cup: 5 });
    assert.equal(positions.length / 3, prepared.vertices);
    assert.equal(indices.length / 3, prepared.triangles);
    let area: number = 0;
    const flat = draw({ rows: 7 });
    for (let i: number = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map((corner) => at(positions, corner));
      const [u, v] = [less(b!, a!), less(c!, a!)];
      const face = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
      assert.ok(size(face) > 0);
      const normal = at(normals, indices[i]!);
      assert.ok(face.x * normal.x + face.y * normal.y + face.z * normal.z > 0);
      const [d, e, f] = indices.slice(i, i + 3).map((corner) => at(flat.positions, corner));
      const [p, q] = [less(e!, d!), less(f!, d!)];
      area += (p.x * q.y - p.y * q.x) / 2;
    }
    assert.ok(nclose(area, prepared.area, 1e-12));
  });

  it("runs its texture from the base at 0 to the tip at 1 and appends to a mesh", () => {
    const { positions, uvs, prepared } = draw({ bend: 20 }, { position: { x: 1, y: 2, z: 3 }, size: 2 });
    assert.deepEqual(positions.slice(0, 3), [1, 2, 3]);
    assert.equal(uvs[1], 0);
    assert.equal(uvs.at(-1), 1);
    const twice = {
      positions: [0, 0, 0],
      normals: [0, 0, 1],
      uvs: [0, 0],
      indices: [] as number[],
    };
    prepared.write(twice, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      size: 1,
      bend: 0,
    });
    assert.equal(Math.min(...twice.indices), 1);
    assert.ok(vclose({ x: twice.positions[3]!, y: twice.positions[4]!, z: 0 }, { x: 0, y: 0, z: 0 }, 0));
  });

  it("crosses a card with a copy a quarter turn about its midrib, keeping one area", () => {
    const card: Partial<IAutoMovieModelBlade> = {
      widths: [
        { at: 0, width: 0.2 },
        { at: 1, width: 0.2 },
      ],
      rows: 1,
    };
    const single = draw(card);
    const crossed = draw({ ...card, crossed: true });
    assert.equal(crossed.prepared.area, single.prepared.area);
    assert.equal(crossed.prepared.vertices, 2 * single.prepared.vertices);
    assert.equal(crossed.prepared.triangles, 2 * single.prepared.triangles);
    assert.equal(crossed.positions.length / 3, crossed.prepared.vertices);
    assert.equal(crossed.indices.length / 3, crossed.prepared.triangles);
    // The first copy is the single card; the second has its width along Z and its
    // face to X, the same midrib and the same texture.
    const n: number = single.prepared.vertices;
    assert.deepEqual(crossed.positions.slice(0, 3 * n), single.positions);
    assert.deepEqual(crossed.uvs.slice(2 * n), single.uvs);
    for (let i: number = 0; i < n; ++i) {
      const first = single.at(single.positions, i);
      const second = crossed.at(crossed.positions, n + i);
      assert.ok(vclose(second, { x: 0, y: first.y, z: -first.x }, 1e-15));
      assert.ok(vclose(crossed.at(crossed.normals, n + i), { x: 1, y: 0, z: 0 }, 1e-15));
    }
    assert.ok(Math.min(...crossed.indices.slice(3 * single.prepared.triangles)) === n);
  });

  it("refuses a blade without area, rows or ordered widths", () => {
    assert.throws(() => draw({ rows: 1 }), /no area/);
    assert.throws(() => draw({ rows: 1.5 }), /rows/);
    assert.throws(() => draw({ length: 0 }), /length/);
    assert.throws(() => draw({ widths: [{ at: 0, width: 1 }] }), /0 to 1/);
    assert.throws(
      () => draw({ widths: [{ at: 0, width: 1 }, { at: 0.5, width: 0 }, { at: 1, width: 1 }] }),
      /between its base and its tip/,
    );
  });
});
