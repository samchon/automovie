import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWardrobeFootBend } from "./prepareWardrobeFootBend";

type Keys = Parameters<typeof prepareWardrobeFootBend>[0];

const transport: IAutoMovieVector3 = point(0, -1, 0);
const keys: Keys = [
  { time: 1, bend: point(1, 1, 1) },
  { time: 3, bend: point(3, 5, 9) },
];

describe("prepareWardrobeFootBend", () => {
  test("guides by the transport bend outside the laid keys", () => {
    const read: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend(keys, transport);

    for (const time of [0, 0.999, 3.001, 5])
      assert.deepStrictEqual(read(time), transport);
  });

  test("holds each key's bend at its own second", () => {
    const read: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend(keys, transport);

    assert.deepStrictEqual(read(1), point(1, 1, 1));
    assert.deepStrictEqual(read(3), point(3, 5, 9));
  });

  test("blends adjacent keys by the minimum-jerk share", () => {
    const read: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend(keys, transport);
    // s(u) = 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985), exact at these
    // dyadic shares: s(1/4) = 53/512, s(1/2) = 1/2, s(3/4) = 459/512.
    for (const [time, share] of [
      [1.5, 53 / 512],
      [2, 1 / 2],
      [2.5, 459 / 512],
    ] as const)
      assert.deepStrictEqual(read(time), point(1 + 2 * share, 1 + 4 * share, 1 + 8 * share));
  });

  test("reads each interval on its own keys and duration", () => {
    const read: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend(
        [
          { time: 0, bend: point(0, 0, 0) },
          { time: 1, bend: point(4, 0, 0) },
          { time: 3, bend: point(4, 8, 0) },
        ],
        transport,
      );

    assert.deepStrictEqual(read(0.5), point(2, 0, 0));
    assert.deepStrictEqual(read(2), point(4, 4, 0));
  });

  test("gives repeated and out-of-order reads the same bends", () => {
    const read: ReturnType<typeof prepareWardrobeFootBend> =
      prepareWardrobeFootBend(keys, transport);
    const times: readonly number[] = [0, 1, 1.25, 1.5, 2, 2.75, 3, 4];
    const forward: IAutoMovieVector3[] = times.map(read);
    // A returned bend is the caller's own copy.
    for (const bend of forward) bend.x = Number.NaN;

    const shuffled: readonly number[] = [2.75, 0, 3, 1.25, 4, 1, 2, 1.5];
    const again: Map<number, IAutoMovieVector3> = new Map(
      shuffled.map((time): [number, IAutoMovieVector3] => [time, read(time)]),
    );
    assert.deepStrictEqual(
      times.map((time): IAutoMovieVector3 => again.get(time)!),
      prepareWardrobeFootBendReference(times),
    );
  });
});

/** The same reads from a fresh reader, in time order. */
function prepareWardrobeFootBendReference(
  times: readonly number[],
): IAutoMovieVector3[] {
  return times.map(prepareWardrobeFootBend(keys, transport));
}

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
