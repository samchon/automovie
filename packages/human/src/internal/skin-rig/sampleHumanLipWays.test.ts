import assert from "node:assert/strict";
import { test } from "vitest";

import { sampleHumanLipWays } from "./sampleHumanLipWays";

test("all lip components share one search per endpoint and hold the ends constant", (): void => {
  const stations: number[] = Array.from({ length: 257 }, (_, i): number => i);
  const slopes: number[] = [1, -1, 2, 0];
  const ways: number[][] = slopes.map((m) => stations.map((z) => m * z));
  const sums: number[][] = slopes.map((m) => stations.map((z) => m * z * z / 2));
  const values: Float64Array = new Float64Array(4);
  let probes: number = 0;
  const counted: number[] = new Proxy(stations, {
    get(target, key, receiver) {
      if (key === "128") ++probes;
      return Reflect.get(target, key, receiver);
    },
  });
  for (const [z, away, mean, searches] of [
    [80.5, 2, 80.5, 2], [192.5, 0, 192.5, 1], [0, 2, 0.5, 1],
    [256, 2, 255.5, 1], [256, 0, 256, 0], [80.5, 2, 80.5, 2],
  ] as const) {
    probes = 0;
    sampleHumanLipWays(counted, ways, sums, z, away, values);
    assert.equal(probes, searches);
    assert.deepEqual([...values], slopes.map((m) => m * mean));
  }
});
