import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { digestContent } from "./digestContent";

test("digests the one clock of twenty tracks once, and separate equal clocks to the same key", (): void => {
  let lists: number = 0;
  const count = (bytes: Uint8Array): string => {
    ++lists;
    return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  };
  const clip = (times: () => number[]): unknown => ({
    tracks: Array.from({ length: 20 }, (_: unknown, node: number): object => ({
      node, times: times(), values: [node, node + 0.5],
    })),
  });
  const clock: number[] = [0, 0.5];
  const shared: string = digestContent(clip((): number[] => clock), count);
  // One clock, the values of each track and the text of the whole.
  const sharedLists: number = lists;
  assert.ok(sharedLists <= 1 + 20 + 1, `sharedLists=${sharedLists}`);
  lists = 0;
  assert.equal(digestContent(clip((): number[] => [0, 0.5]), count), shared);
  assert.ok(lists <= 20 + 20 + 1, `separateLists=${lists}`);
  assert.ok(sharedLists < lists, `shared ${sharedLists} should stay below separate ${lists}`);
});

test("digests equal values alike whatever holds them, and any other number apart", (): void => {
  const plain = { times: [0, 1.5], nodes: [{ id: "a", at: -0 }] };
  const typed = { nodes: [{ at: 0, id: "a" }], times: Float64Array.of(-0, 1.5) };
  assert.equal(digestContent(typed), digestContent(plain));
  assert.notEqual(
    digestContent({ ...plain, times: [0, 1.5 + Number.EPSILON] }),
    digestContent(plain),
  );
  assert.notEqual(digestContent({ ...plain, times: [] }), digestContent(plain));
});
