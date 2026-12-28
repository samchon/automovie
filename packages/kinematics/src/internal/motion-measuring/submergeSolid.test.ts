import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple, IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readWords } from "../test/readWords";
import type { ISubmergible } from "./ISubmergible";
import { commonArea } from "./commonArea";
import { cutOutline } from "./cutOutline";
import { submergeSolid } from "./submergeSolid";

const PLAIN = { id: "one", material: "any", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;

function submerge(solid: IAutoMovieRigSolid): ISubmergible {
  const found: ISubmergible | null = submergeSolid(solid);
  if (!found) throw new Error("The solid has no inside.");
  return found;
}

const near = (value: number, wanted: number, slack: number = 1e-12): void => assert.ok(Math.abs(value - wanted) <= slack, `${value} instead of ${wanted}`);

describe("The volume of a solid below a plane", (): void => {
  test("a box of 2 by 4 by 6 m", (): void => {
    const box: ISubmergible = submerge({ ...PLAIN, kind: "box", halfExtents: { x: 1, y: 2, z: 3 } });
    for (const depth of [0, 0.5, 1, 3, 4]) near(box.below(2 - depth, 0, 1, 0)[0], 12 * depth, 1e-9);
    near(box.below(-9, 0, 0, 1)[0], 48, 1e-9);
  });

  test("closed-form box matches independent triangulated box oracle across oblique, 2D, tiny-normal and grazing planes", (): void => {
    const hx = 1.25;
    const hy = 2.5;
    const hz = 0.75;
    const closedBox: ISubmergible = submerge({ ...PLAIN, kind: "box", halfExtents: { x: hx, y: hy, z: hz } });
    // Independent 12-triangle closed mesh oracle of the exact same box.
    const corners: readonly number[] = [
      hx, hy, hz, hx, hy, -hz, hx, -hy, hz, hx, -hy, -hz,
      -hx, hy, hz, -hx, hy, -hz, -hx, -hy, hz, -hx, -hy, -hz,
    ];
    const tris: readonly number[] = [
      0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4,
      2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5,
    ];
    const meshBox: ISubmergible = submerge({
      ...PLAIN, kind: "mesh", closed: true,
      positions: Float64Array.from(corners), indices: Uint32Array.from(tris),
    });
    const normals: readonly (readonly [number, number, number])[] = [
      [1, 0, 0], [0, 1, 0], [0, 0, 1],
      [0.6, 0.8, 0], [0, 0.6, -0.8], [-0.8, 0, 0.6],
      [1 / 3, 2 / 3, 2 / 3], [-2 / 7, 3 / 7, 6 / 7], [0.5, -0.5, Math.SQRT1_2],
      // Near-zero component (cancellation stress test).
      [1e-12, 0.6, 0.8], [1e-12, 1e-12, 1],
    ];
    const whole = 8 * hx * hy * hz;
    for (const [rx, ry, rz] of normals) {
      const len = Math.sqrt(rx * rx + ry * ry + rz * rz);
      const [nx, ny, nz] = [rx / len, ry / len, rz / len];
      const reach = hx * Math.abs(nx) + hy * Math.abs(ny) + hz * Math.abs(nz);
      for (const frac of [-1.2, -1, -0.85, -0.5, -0.2, 0, 0.15, 0.5, 0.85, 1, 1.2]) {
        const h = frac * reach;
        const [a0, a1] = closedBox.below(h, nx, ny, nz);
        const [b0, b1] = meshBox.below(h, nx, ny, nz);
        assert.equal(a0, a1);
        assert.ok(a0 >= 0 && a0 <= whole + 1e-12);
        near(a0, b0, 1e-11 * whole);
        near(a1, b1, 1e-11 * whole);
      }
    }
  });

  test("a ball has the volume of its cap", (): void => {
    const ball: ISubmergible = submerge({ ...PLAIN, kind: "sphere", radius: 0.5 });
    for (const depth of [0, 0.2, 0.5, 1]) near(ball.below(0.5 - depth, 1, 0, 0)[0], (Math.PI * depth ** 2 * (1.5 - depth)) / 3);
  });

  test("a corner that points down has a share as the cube of its depth", (): void => {
    const points: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 3, z: 0 }, { x: -1, y: 3, z: 1 }, { x: 0, y: 3, z: -2 }];
    const corner: ISubmergible = submerge({ ...PLAIN, kind: "hull", points });
    for (const depth of [0.3, 1.5, 3]) near(corner.below(-depth, 0, 1, 0)[0], corner.below(-9, 0, 1, 0)[0] * (depth / 3) * (depth / 3) ** 2, 1e-12);
  });

  test("a cylinder lies between two prisms", (): void => {
    const tin: ISubmergible = submerge({ ...PLAIN, kind: "cylinder", radius: 1, halfLength: 2 });
    const [least, most] = tin.below(0, 1, 0, 0);
    assert.ok(least <= 2 * Math.PI && most >= 2 * Math.PI && most - least < 0.02 * Math.PI);
  });

  test("a round solid that the plane does not cut has none or all of its volume", (): void => {
    const tin: ISubmergible = submerge({ ...PLAIN, kind: "cylinder", radius: 1, halfLength: 2 });
    const pill: ISubmergible = submerge({ ...PLAIN, kind: "capsule", radius: 1, halfLength: 2 });
    // Leaning by 3 to 4, the tin reaches 0.6 * 1 + 0.8 * 2 from its middle and the pill 1 + 0.8 * 2.
    for (const [solid, reach, whole] of [[tin, 2.2, 4 * Math.PI], [pill, 2.6, (16 * Math.PI) / 3]] as const) {
      for (const [least, most] of [solid.below(-reach - 1e-9, 0.6, 0.8, 0), solid.below(-reach - 1e-9, 0, -0.8, 0.6)]) {
        near(least, whole);
        near(most, whole);
      }
      assert.deepEqual(solid.below(reach + 1e-9, 0.6, 0.8, 0), [0, 0]);
      const [least, most] = solid.below(0.1 - reach, 0.6, 0.8, 0);
      assert.ok(least < whole && most > least);
    }
  });

  test("a capsule lies between two solids of flat faces", (): void => {
    const pill: ISubmergible = submerge({ ...PLAIN, kind: "capsule", radius: 1, halfLength: 2 });
    const whole: number = 4 * Math.PI + (4 * Math.PI) / 3;
    for (const [height, x, y, wanted] of [[0, 1, 0, whole / 2], [0, 0, 1, whole / 2], [-9, 0, 1, whole], [2, 0, 1, (2 * Math.PI) / 3]] as const) {
      const [least, most] = pill.below(height, x, y, 0);
      assert.ok(least <= wanted && most >= wanted && most - least < 0.02 * whole);
    }
  });

  test("a closed mesh that is not convex counts what is missing in its corner", (): void => {
    const outline: readonly AutoMovieVector2Tuple[] = [[0, 0], [3, 0], [3, 1], [1, 1], [1, 4], [0, 4]];
    const positions: number[] = [0, 1].flatMap((z) => outline.flatMap(([x, y]) => [x, y, z]));
    const indices: number[] = [];
    for (const triangle of cutOutline(outline)) {
      const [a, b, c] = triangle.map(([x, y]) => outline.findIndex((one) => one[0] === x && one[1] === y));
      indices.push(a!, c!, b!, 6 + a!, 6 + b!, 6 + c!);
    }
    outline.forEach((_, side) => {
      const next: number = (side + 1) % 6;
      indices.push(side, next, 6 + next, side, 6 + next, 6 + side);
    });
    const mesh = { ...PLAIN, kind: "mesh", positions: Float64Array.from(positions), indices: Uint32Array.from(indices) } as const;
    const bend: ISubmergible = submerge({ ...mesh, closed: true });
    near(bend.below(-9, 0, 1, 0)[0], 6);
    near(bend.below(-0.5, 0, 1, 0)[0], 1.5);
    near(bend.below(-2, 0, 1, 0)[0], 4);
    assert.equal(submergeSolid({ ...mesh, closed: false }), null);
  });

  test.each([16, 32])("closed %i-sided prism defers face work until cut and skips face loops when above or fully submerged", (sides): void => {
    // Closed regular prism of radius 1 and height 2 (y in [-1, 1]): 2*sides + 2 vertices, 4*sides triangles.
    const pos: number[] = [0, -1, 0, 0, 1, 0];
    for (let i = 0; i < sides; ++i) {
      const a = (2 * Math.PI * i) / sides;
      const x = AutoMovieGeometryMath.cos(a);
      const z = AutoMovieGeometryMath.sin(a);
      pos.push(x, -1, z, x, 1, z);
    }
    const idx: number[] = [];
    for (let i = 0; i < sides; ++i) {
      const own = 2 + 2 * i;
      const next = 2 + 2 * ((i + 1) % sides);
      idx.push(0, own, next, 1, next + 1, own + 1);
      idx.push(own, own + 1, next + 1, own, next + 1, next);
    }
    const rawPositions = Float64Array.from(pos);
    const rawIndices = Uint32Array.from(idx);
    const faceIndices = rawIndices.length;
    let positionReads = 0;
    let indexReads = 0;
    const observe = <T extends Float64Array | Uint32Array>(buf: T, onRead: () => void): T =>
      new Proxy(buf, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) onRead();
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    const prism = submerge({
      ...PLAIN,
      kind: "mesh",
      closed: true,
      positions: observe(rawPositions, () => { ++positionReads; }),
      indices: observe(rawIndices, () => { ++indexReads; }),
    });
    const exactVolume = sides * AutoMovieGeometryMath.sin((2 * Math.PI) / sides);

    // 1. Setup reads vertex positions once and performs zero face index reads.
    assert.equal(positionReads, rawPositions.length);
    assert.equal(indexReads, 0, "setup must defer face index reads until a solid actually dips below the plane");

    // 2. Above-plane queries (least >= 0) never enter the face loop or re-read positions.
    for (let q = 0; q < 8; ++q) assert.deepEqual(prism.below(2 + q, 0, 1, 0), [0, 0]);
    assert.equal(indexReads, 0);
    assert.equal(positionReads, rawPositions.length);

    // 3. First fully-submerged query (greatest <= 0) computes total volume once; 8 repeats do 0 face reads.
    near(prism.below(-2, 0, 1, 0)[0], exactVolume, 1e-11);
    assert.equal(indexReads, faceIndices);
    for (let q = 0; q < 8; ++q) near(prism.below(-3 - q, 0, 1, 0)[0], exactVolume, 1e-11);
    assert.equal(indexReads, faceIndices, "repeated fully-submerged queries must skip the face loop");

    // 4. Positive control: partial cut enters the face loop and yields exact half-volume.
    const beforePartial = indexReads;
    near(prism.below(0, 0, 1, 0)[0], exactVolume / 2, 1e-11);
    assert.ok(indexReads > beforePartial, "partial cut must visit faces");
    const afterFirstPartial = indexReads;
    near(prism.below(0, 1, 0, 0)[0], exactVolume / 2, 1e-11);
    assert.equal(indexReads - afterFirstPartial, faceIndices);
    // Subsequent fully-submerged query still skips the face loop completely.
    const beforeFullAgain = indexReads;
    near(prism.below(-5, 0, 1, 0)[0], exactVolume, 1e-11);
    assert.equal(indexReads, beforeFullAgain);
    assert.equal(positionReads, rawPositions.length);
  });

  test("cylinder and capsule reuse ring directions across inner and outer solids", (): void => {
    const { cos, sin } = AutoMovieGeometryMath;
    const step: number = Math.PI / 16;
    // Each cosine and sine reads words, so a solid that evaluates one ring for both of its
    // shells reads no more of them than these lists of what it needs.
    const ring: readonly (() => number)[] = Array.from({ length: 64 }, (_, side) => (2 * Math.PI * side) / 64)
      .flatMap((angle) => [() => cos(angle), () => sin(angle)]);
    const chord = (): number => cos(Math.PI / 64);
    const meridian: readonly (() => number)[] = Array.from({ length: 16 }, (_, at) => step * (at < 8 ? at - 7 : at - 8))
      .flatMap((angle) => [() => cos(angle), () => sin(angle)]);
    const needed = (count: number, asked: readonly (() => number)[]): number => {
      assert.equal(asked.length, count);
      return readWords(() => asked.map((one) => one())).words.length;
    };

    const { value: tin, words: tinWords } = readWords(() =>
      submerge({ ...PLAIN, kind: "cylinder", radius: 1, halfLength: 2 }));
    assert.ok(tinWords.length > 0 && tinWords.length <= needed(129, [chord, ...ring]));
    const [cLow, cHigh] = tin.below(0, 1, 0, 0);
    assert.ok(cLow <= 2 * Math.PI && cHigh >= 2 * Math.PI);

    const { value: pill, words: pillWords } = readWords(() =>
      submerge({ ...PLAIN, kind: "capsule", radius: 1, halfLength: 2 }));
    assert.ok(pillWords.length > 0 && pillWords.length <= needed(162, [chord, () => cos(step / 2), ...ring, ...meridian]));
    const whole: number = 4 * Math.PI + (4 * Math.PI) / 3;
    const [pLow, pHigh] = pill.below(0, 1, 0, 0);
    assert.ok(pLow <= whole / 2 && pHigh >= whole / 2);
  });
});

describe("The area that two outlines share", (): void => {
  const square: readonly AutoMovieVector2Tuple[] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const moved = (move: (corner: AutoMovieVector2Tuple) => AutoMovieVector2Tuple) => commonArea(cutOutline(square.map(move)), cutOutline(square));

  test("a square that is shifted or turned on its own size", (): void => {
    for (const shift of [0, 0.25, 0.9]) near(moved(([x, y]) => [x + shift, y]), 1 - shift);
    assert.equal(moved(([x, y]) => [x + 2, y]), 0);
    const half: number = Math.SQRT1_2;
    near(moved(([x, y]) => [half * (x - y), half * (x + y)]), 2 * (Math.SQRT2 - 1));
  });

  test("an outline that crosses itself has the area of its loops, and a straight one has none", (): void => {
    // The diagonals of the square leave two of its four quarters.
    const bow: readonly AutoMovieVector2Tuple[] = [[-0.5, -0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, 0.5]];
    near(commonArea(cutOutline(bow), cutOutline(square)), 0.5);
    assert.deepEqual(cutOutline([[0, 0], [1, 0], [2, 0]]), []);
  });
});
