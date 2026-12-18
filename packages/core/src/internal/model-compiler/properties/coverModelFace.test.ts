import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { coverModelFace } from "./coverModelFace";

const at = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });

/** A box outline about a middle. */
const box = (
  x: number,
  z: number,
  width: number,
  depth: number,
): IAutoMovieVector3[] => [
  at(x - width / 2, z - depth / 2),
  at(x + width / 2, z - depth / 2),
  at(x + width / 2, z + depth / 2),
  at(x - width / 2, z + depth / 2),
];

const round = (sides: number, width: number, depth: number) =>
  Array.from({ length: sides }, (_, k): IAutoMovieVector3 => {
    const angle: number = (2 * Math.PI * k) / sides;
    return at((width / 2) * Math.cos(angle), (depth / 2) * Math.sin(angle));
  });

function check(
  face: IAutoMovieVector3[],
  walls: IAutoMovieVector3[][],
  x: number,
  z: number,
): void {
  const found = coverModelFace(face, walls);
  assert.ok(nclose(found.x, x, 1e-9), `${found.x} is not ${x}`);
  assert.ok(nclose(found.z, z, 1e-9), `${found.z} is not ${z}`);
}

describe("coverModelFace", () => {
  it("fills a rectangle", () => {
    check(box(0, 0, 3, 2), [], 1.5, 1);
  });

  it("reaches the corners of an eight-sided top", () => {
    check(round(8, 0.8, 0.5), [], 0.4 * Math.SQRT1_2, 0.25 * Math.SQRT1_2);
  });

  it("takes half of a diamond, from the middles of its edges", () => {
    check([at(2, 0), at(0, 1), at(-2, 0), at(0, -1)], [], 1, 0.5);
  });

  it("stops at the nearer edge of a face that lies off the middle", () => {
    check(box(0.25, 0, 1.5, 2), [], 0.5, 1);
  });

  it("stays between the posts of an open crate", () => {
    const width: number = 0.5;
    const depth: number = 0.3;
    const wall: number = 0.018;
    const posts: IAutoMovieVector3[][] = [-1, 1].flatMap((sign) => [
      ...[-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((across) =>
        box(
          across * (width - wall),
          (sign * (depth - wall)) / 2,
          wall,
          wall,
        ),
      ),
      ...[-0.3, -0.1, 0.1, 0.3].map((across) =>
        box(
          (sign * (width - wall)) / 2,
          across * (depth - wall),
          wall,
          wall,
        ),
      ),
    ]);
    check(
      box(0, 0, width, depth),
      posts,
      width / 2 - wall,
      depth / 2 - wall,
    );
  });

  it("stays inside eight panels that stand round it aslant", () => {
    const outer: IAutoMovieVector3[] = round(8, 0.6, 0.4);
    const inner: IAutoMovieVector3[] = round(8, 0.6 * 0.88, 0.4 * 0.88);
    const panels: IAutoMovieVector3[][] = outer.map((corner, k) => {
      const next: number = (k + 1) % 8;
      return [inner[k]!, corner, outer[next]!, inner[next]!];
    });
    check(
      outer,
      panels,
      0.3 * 0.88 * Math.SQRT1_2,
      0.2 * 0.88 * Math.SQRT1_2,
    );
  });

  it("never finds less than a search over every width does", () => {
    const face: IAutoMovieVector3[] = [
      at(2, -0.5),
      at(1.2, 1.4),
      at(-1, 1.7),
      at(-1.9, 0.2),
      at(-0.6, -1.5),
    ];
    const post: IAutoMovieVector3[] = [at(0.9, 0.5), at(1.3, 0.8), at(0.8, 1)];
    const { x, z } = coverModelFace(face, [post]);
    const free = (px: number, pz: number): boolean => {
      for (let i: number = 0; i < face.length; ++i) {
        const a: IAutoMovieVector3 = face[i]!;
        const b: IAutoMovieVector3 = face[(i + 1) % face.length]!;
        if ((b.x - a.x) * (pz - a.z) - (b.z - a.z) * (px - a.x) < -1e-9)
          return false;
      }
      return true;
    };
    const fits = (w: number, d: number): boolean => {
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) if (!free(sx * w, sz * d)) return false;
      // The post is clear when no point of its edges lies inside.
      for (let i: number = 0; i < 3; ++i)
        for (let t: number = 0; t <= 1; t += 1 / 256) {
          const a: IAutoMovieVector3 = post[i]!;
          const b: IAutoMovieVector3 = post[(i + 1) % 3]!;
          if (
            Math.abs(a.x + t * (b.x - a.x)) < w - 1e-9 &&
            Math.abs(a.z + t * (b.z - a.z)) < d - 1e-9
          )
            return false;
        }
      return true;
    };
    assert.ok(fits(x, z));
    let most: number = 0;
    for (let w: number = 0.01; w < 2; w += 0.01)
      for (let d: number = 0.01; d < 2; d += 0.01)
        if (w * d > most && fits(w, d)) most = w * d;
    assert.ok(x * z >= most);
    assert.ok(x * z <= most * 1.05);
  });

  it("refuses a site beside its face or under a wall", () => {
    assert.throws(() => coverModelFace(box(2, 0, 1, 1), []));
    assert.throws(() => coverModelFace(box(0, 0, 4, 4), [box(0, 0, 1, 1)]));
  });
});
