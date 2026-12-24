import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeLayers } from "./writeLayers";

const place = { x: 0, y: 0, z: 0 } as const;
const schedule = { seconds: Float64Array.of(0, 10, 2, 6) } as unknown as IAutoMovieResolvedSchedule;

/** A bed that is dug and a heap that takes what was dug between seconds 2 and 6. */
const staging = {
  bodies: [
    { layers: [{ id: "bed", link: 0, repose: 35, patches: [{ depth: 0.2, within: null }], lays: [], by: null }] },
    { layers: [{ id: "heap", link: 1, repose: 35, patches: [], by: null, lays: [{
      begin: 2, end: 3, from: { body: 2, link: 0 }, place, radius: 0.1, volume: 0.04, of: { body: 0, layer: 0 },
    }] }] },
    {},
  ],
} as unknown as IAutoMovieResolvedStaging;

describe("the matter over the links", (): void => {
  test("is laid down in its seconds and counted at the layer that it came from", (): void => {
    const [bed, heap, ...rest] = writeLayers(staging, schedule, 10);
    assert.deepEqual(rest, []);
    assert.deepEqual([bed!.body, bed!.given, bed!.lays], [0, [{ interval: { start: 2, end: 6 }, volume: 0.04 }], []]);
    assert.deepEqual([heap!.body, heap!.given, heap!.lays], [1, [], [
      { interval: { start: 2, end: 6 }, from: { body: 2, link: 0 }, place, radius: 0.1, volume: 0.04 },
    ]]);
  });

  test("lays down only what the motion still shows", (): void => {
    const [half, heap] = writeLayers(staging, schedule, 4);
    assert.deepEqual([half!.given.map(({ volume }) => volume), heap!.lays[0]!.volume], [[0.02], 0.02]);
    assert.deepEqual(writeLayers(staging, schedule, 1)[1]!.lays, []);
  });
});
