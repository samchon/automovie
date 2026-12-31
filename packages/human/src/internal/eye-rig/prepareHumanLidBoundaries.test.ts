import assert from "node:assert/strict";
import { test } from "vitest";

import { matchHumanLidArcs } from "./matchHumanLidArcs";
import { prepareHumanLidBoundaries } from "./prepareHumanLidBoundaries";

test.each([8, 16])("Carry ordered parent edges through unequal rim subdivision at %i edges", (count) => {
  const sample = (sign: number, cut: boolean) => {
    const positions: number[] = [];
    const indices: number[] = [];
    const size = 3 * count;
    // Equal slopes on either half give uniform chord stations. Each
    // lower edge covers half an upper interval in the opposite order.
    for (let i = 0; i < size; ++i) {
      const t = i <= count ? i / count : (size - i) / (2 * count);
      positions.push(0, (i <= count ? 1 : -1) * 0.003 * Math.min(t, 1 - t), sign * (0.02 + 0.01 * t));
      const next = cut && i === count ? size + 2 : (i + 1) % size;
      indices.push(i, next, size, next, i, size + 1);
    }
    positions.push(0.001, 0, sign * 0.025, -0.001, 0, sign * 0.025);
    if (cut) positions.push(...positions.slice(3 * (count + 1), 3 * (count + 2)));
    const coordinates = new Float64Array(positions.length);
    coordinates[3 * size] = 1;
    let visits = 0;
    const read = prepareHumanLidBoundaries({
      bodyMesh: {
        positions, normals: null, uvs: null, skin: null,
        indices: new Proxy(indices, {
          get(source, key) {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
            return Reflect.get(source, key);
          },
        }),
      },
      coordinates, owners: ["eye.pocket", "head.mass"],
    });
    assert.equal(visits, 0);
    const first = read();
    for (let i = 0; i < count; ++i) assert.equal(read(), first);
    assert.equal(visits, indices.length);
    return first.margins.get(sign);
  };
  for (const sign of [-1, 1]) {
    const paths = sample(sign, false)!;
    const top = paths.find((path) => path.length === count + 1)!;
    const bottom = paths.find((path) => path.length === 2 * count + 1)!;
    const station = (v: number) => v <= count ? v / count : (3 * count - v) / (2 * count);
    const chart = (v: number) => sign > 0 ? station(v) : 1 - station(v);
    assert.equal(top[0], bottom[0]);
    assert.equal(top.at(-1), bottom.at(-1));
    const pairs = matchHumanLidArcs(top.map(chart), bottom.map(chart));
    assert.deepEqual(pairs, Array.from({ length: count - 1 }, (_, i) => [i + 1, 2 * i + 2]));
    for (let i = 0; i < 2 * count; ++i) {
      const parent = Math.floor(i / 2);
      const start = station(top[parent]!);
      const finish = station(top[parent + 1]!);
      assert.equal(finish - start, sign / count);
      assert.equal(station(bottom[i]!), start + (i % 2) * (finish - start) / 2);
    }
    // A duplicated seam has identical stations and distinct endpoints.
    // Reusing the parent's partner would conceal a broken loop.
    assert.equal(sample(sign, true), undefined);
    assert.deepEqual(sample(sign, false), paths);
  }
});

test("the edges of the lids are recovered at the first read, and once for all readers", (): void => {
  let recovered: number = 0;
  const read: ReturnType<typeof prepareHumanLidBoundaries> = prepareHumanLidBoundaries({
    bodyMesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, skin: null,
      get indices(): number[] {
        ++recovered;
        return [0, 1, 2];
      },
    },
    coordinates: new Float64Array(9),
    owners: ["trunk"],
  });
  assert.equal(recovered, 0);
  const first: ReturnType<typeof read> = read();
  assert.equal(first.margins.size, 0);
  assert.equal(read(), first);
  assert.equal(recovered, 1);
});
