import { projectHumanMicroRelief } from "./projectHumanMicroRelief";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { beforeAll, test } from "vitest";

import type { IHumanMicroRelief } from "./IHumanMicroRelief";
import { drawHumanSkinGrain } from "./drawHumanSkinGrain";
import { prepareHumanMicroRelief } from "./prepareHumanMicroRelief";

type IRelief = IHumanMicroRelief["height"];

/** Heights along a 4 mm line of a surface that faces forward. */
function line(relief: IRelief, step: number): number[] {
  const out: number[] = [];
  for (let along: number = 0; along < 0.004; along += step)
    out.push(relief([0.1, 1.5 + along, 0.02], [1, 0, 0]));
  return out;
}

/** Root mean square slope along that line. */
function slope(relief: IRelief): number {
  const heights: number[] = line(relief, 0.00005);
  let sum: number = 0;
  for (let i: number = 1; i < heights.length; ++i)
    sum += (((heights[i]! - heights[i - 1]!) / 0.00005) * ((heights[i]! - heights[i - 1]!) / 0.00005));
  return Math.sqrt(sum / (heights.length - 1));
}

let fine: IRelief;
let coarse: IRelief;
let hollow: IRelief;
let blurred: IRelief;
let neutral: Uint8Array;

beforeAll((): void => {
  // The source's own pattern, at the depth its tile has there.
  function metres({ height }: IHumanMicroRelief): IRelief {
    return (point: readonly number[], normal: readonly number[]): number => 0.00000825 * height(point, normal);
  }
  const [sharp, wide]: IHumanMicroRelief[] = [0.00005, 0.00016].map(
    (texel: number): IHumanMicroRelief => prepareHumanMicroRelief(texel, 912811),
  );
  [fine, coarse] = [metres(sharp!), metres(wide!)];
  [hollow, blurred] = [sharp!.cavity, wide!.cavity];
  neutral = sharp!.tile.draw(0);
});

test("the grain stays within tens of microns and repeats after 51.2 mm", (): void => {
  const heights: number[] = line(fine, 0.00005);
  assert.ok(heights.every((value: number): boolean => Math.abs(value) < 0.00008));
  assert.ok(Math.max(...heights) - Math.min(...heights) > 0.000005);
  for (const normal of [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
    assert.ok(nclose(
      fine([0.1, 1.5, 0.02], normal), fine([0.1512, 1.5512, 0.0712], normal), 1e-10,
    ));
});

test("the tile's image holds the slopes of its height and repeats", (): void => {
  const { size, edge, draw } = prepareHumanMicroRelief(0.00005, 912811).tile;
  assert.equal(size, 1024);
  assert.ok(nclose(edge, 0.0512, 1e-12));
  const pixels: Uint8Array = draw(0.00000825);
  assert.equal(pixels.length, 3 * size * size);
  const mean: [number, number] = [0, 0];
  let square: number = 0;
  for (let i: number = 0; i < pixels.length; i += 3) {
    const [x, y, z]: number[] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!].map((value: number): number => value / 127.5 - 1);
    mean[0] += x! / z!;
    mean[1] += y! / z!;
    square += (x! * x! + y! * y!) / (z! * z!);
  }
  // A field that repeats rises as much as it falls. The source states the mean square slope.
  for (const value of mean) assert.ok(Math.abs(value) / (size * size) < 0.004, String(value));
  assert.ok(square / (size * size) > 0.004 && square / (size * size) < 0.03, String(square / (size * size)));
});

test("zero grain leaves the neutral normal tile without sampling either field", (): void => {
  const flat: IHumanMicroRelief = prepareHumanMicroRelief(0.00005, null);
  const point: number[] = [0.1, 1.5, 0.02];
  let reads: number = 0;
  const normal: number[] = new Proxy([1, 0, 0], {
    get(target, key): unknown {
      ++reads;
      return Reflect.get(target, key);
    },
  });
  assert.equal(flat.height(point, normal), 0);
  assert.equal(flat.cavity(point, normal), 0);
  assert.equal(reads, 0);
  const pixels: Uint8Array = flat.tile.draw(0);
  assert.deepEqual(pixels, neutral);
  assert.equal(pixels.length, 3 * 1024 * 1024);
  assert.ok(pixels.every((byte: number, i: number): boolean => byte === (i % 3 === 2 ? 255 : 128)));
  // Active relief must read the direction for each of the two fields.
  fine(point, normal);
  const heightReads: number = reads;
  hollow(point, normal);
  assert.ok(heightReads > 0 && reads > heightReads);
});

test("a colour edit filters only the cavity and a wrinkle edit only the height", (): void => {
  const raw = drawHumanSkinGrain(912811);
  let draws: number = 0;
  let heights: number = 0;
  let cavities: number = 0;
  const read = (seed: number): ReturnType<typeof drawHumanSkinGrain> => {
    assert.equal(seed, 912811);
    ++draws;
    return {
      get height() { ++heights; return raw.height; },
      get cavity() { ++cavities; return raw.cavity; },
      mean: raw.mean,
    };
  };
  const colour = prepareHumanMicroRelief(0.00016, 912811, read);
  const wrinkles = prepareHumanMicroRelief(0.00016, 912811, read);
  assert.equal(draws, 0);
  const normal = [1, 0, 0];
  const points = [[0, -0.00005, 0], [0, 0, 0], [0, 0.0512, 0], [0, 0.05125, 0]];
  for (const point of points)
    assert.equal(colour.cavity(point, normal), blurred(point, normal));
  assert.deepEqual([draws, heights, cavities], [1, 0, 1]);
  for (const point of points)
    assert.equal(0.00000825 * wrinkles.height(point, normal), coarse(point, normal));
  assert.deepEqual([draws, heights, cavities], [2, 1, 1]);
});

test("a coarser image takes a gentler slope", (): void => {
  // The source's tile holds a mean square slope of about 0.0087 in two axes.
  assert.ok(slope(fine) > 0.02 && slope(fine) < 0.2, String(slope(fine)));
  assert.ok(slope(coarse) < slope(fine) && slope(coarse) > 0.005, String(slope(coarse)));
});

test("hollows lie where the skin is low and take nothing on the mean", (): void => {
  let sum: number = 0;
  let low: number = 0;
  let count: number = 0;
  let deepest: number = 0;
  let spread: number = 0;
  let soft: number = 0;
  // Every fourth pixel of the whole tile, off the pixels' own phase.
  for (let up: number = 0; up < 1024; up += 4)
    for (let across: number = 0; across < 1024; across += 4) {
      const point: number[] = [0.1, 0.00005 * up, 0.00005 * across];
      const value: number = hollow(point, [1, 0, 0]);
      sum += value;
      deepest = Math.max(deepest, value);
      spread += value * value;
      const mean: number = blurred(point, [1, 0, 0]);
      soft += mean * mean;
      if (value < 0.3) continue;
      low += fine(point, [1, 0, 0]);
      ++count;
    }
  // The source's mean over all its pixels, whose spread of 0.13 leaves 0.0005 to these 65,536.
  assert.ok(Math.abs(sum / 65536) < 0.0025, String(sum / 65536));
  assert.ok(deepest > 0.8 && deepest <= 1 - 0.12783, String(deepest));
  // A coarser image holds less of it, and still the wide pits.
  assert.ok(soft < 0.95 * spread && soft > 0.3 * spread, String(soft / spread));
  assert.ok(count > 500 && low / count < -0.00001, `${count} ${low / count}`);
});

test("turning the surface blends the projections without a jump", (): void => {
  let last: number | undefined;
  for (let angle: number = 0; angle <= Math.PI / 2; angle += Math.PI / 720) {
    const height: number = fine([0.1, 1.5, 0.02], [AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle)]);
    if (last !== undefined) assert.ok(Math.abs(height - last) < 0.000002);
    last = height;
  }
});

test("Read only contributing microrelief texels for axis normals", (): void => {
  for (const size of [16, 32]) {
    const tile = Float32Array.from({ length: size * size }, (_, i) => i / size - 2);
    let reads: number = 0;
    const field = new Proxy(tile, {
      get(values, key): number { ++reads; return values[Number(key)]!; },
    });
    function sample(x: number, y: number): number {
      const i = Math.floor(x);
      const j = Math.floor(y);
      let sum = 0;
      for (const dx of [0, 1])
        for (const dy of [0, 1])
          sum += tile[(i + dx + size) % size + size * ((j + dy + size) % size)]! *
            (1 - Math.abs(x - i - dx)) * (1 - Math.abs(y - j - dy));
      return sum;
    }
    for (let i = 0; i < size; ++i) {
      const [x, y, z] = [i - 0.3, size - 0.5, -0.25] as const;
      const values = [sample(z, y), sample(z - 0.084 * size, x - 0.084 * size),
        sample(x + 0.321 * size, y + 0.321 * size)];
      for (const normal of [[1, -0, 0], [-0, -1, 0], [0, 0, 1], [1, -2, 3], [-1, 0, -0]]) {
        reads = 0;
        const weights = normal.map((w) => w * w * w * w);
        const expected = weights.reduce((sum, w, k) => sum + w * values[k]!, 0) /
          weights.reduce((sum, w) => sum + w, 0);
        assert.ok(nclose(projectHumanMicroRelief(field, size, 1, [x, y, z], normal), expected, 1e-12));
        assert.equal(reads, normal.filter(Boolean).length * 4);
      }
    }
  }
});
