import type {
  IAutoMovieCompilerRequest, IAutoMovieCompilerVerdict, IAutoMovieEnvironmentCollisionShape, IAutoMovieShotPath,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { filmQueries } from "../binding/filmQueries";
import { rail } from "../camera/rail";
import type { IShotReader } from "../reader/IShotReader";
import { certifyCamera } from "./certifyCamera";

type IKey = Omit<IAutoMovieShotPath.IKey, "location">;

/** A ball of 0.1 m, `x` metres beside the place `z` of the path. */
function ball(z: number, x: number = 0): IAutoMovieEnvironmentCollisionShape {
  return {
    id: "ball", entryId: "ball", partId: null, anchored: true, material: null,
    frame: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    bounds: { min: { x: x - 0.1, y: -0.1, z: z - 0.1 }, max: { x: x + 0.1, y: 0.1, z: z + 0.1 } },
    geometry: { kind: "sphere", radius: 0.1 },
  };
}

/** A camera ball of 0.1 m on a straight path of 4 m along +Z, seen from second 1 to `end`. */
function certify(
  keys: readonly IKey[],
  obstacle: IAutoMovieEnvironmentCollisionShape,
  options: { end?: number; terminal?: boolean; smooth?: boolean } = {},
): IAutoMovieCompilerVerdict {
  const { end = 2, terminal = false, smooth = false } = options;
  const placement = { type: "path", outside: "hold", keys, path: {
    points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }], join: smooth ? "smooth" : "straight",
  } } as const;
  const course: NonNullable<ReturnType<typeof rail>> = rail(placement)!;
  const reader = {
    binding: {
      shot: { id: "shot", placement, clearance: { type: "refuse", radius: 0.1 }, solve: { type: "follow" } },
      range: { start: { n: 0n, d: 1n }, end: { n: 4n, d: 1n } }, performers: [], props: [],
    },
    obstacles: [obstacle],
    read: (second: number) => ({ success: true, value: { camera: course(second) } }),
  } as unknown as IShotReader;
  return certifyCamera({ motion: { query: {} } } as unknown as IAutoMovieCompilerRequest,
    {} as ReturnType<typeof filmQueries>, reader, 1, end, terminal, []);
}

// The camera is at z = 4 u² for the share u of the second. It runs at 8 m/s at
// the end, where the mean is 4 m/s. From z = 1 at second 1.5 it passes 3 m in
// half a second, and the mean allows 2 m. Both ends of that half lie 1.3 m from
// the camera ball, so the mean speed proves a clearance that the ball in the
// middle breaks.
test("finds the obstacle that only the greatest speed of an eased move reveals", (): void => {
  const eased: readonly IKey[] = [{ seconds: 1, distance: 0, easing: "easeIn" }, { seconds: 2, distance: 4 }];
  const verdict: IAutoMovieCompilerVerdict = certify(eased, ball(2.5));
  assert.equal(verdict.type, "violation");
  assert.ok(verdict.type === "violation");
  // The camera and the ball are closer than 0.2 m between the roots of 4 u² = 2.3 and 2.7.
  const { filmTime } = verdict.witness as { filmTime: number };
  assert.ok(filmTime >= 1 + Math.sqrt(2.3) / 2 && filmTime <= 1 + Math.sqrt(2.7) / 2);
  assert.equal(certify(eased, ball(2.5, 0.25)).type, "proof");
});

// With x1 = 0 and y1 = 1 the curve leaves its key at an unbounded speed. The way
// over a span stays finite.
test("decides a move whose easing starts at an unbounded speed", (): void => {
  const keys: readonly IKey[] = [
    { seconds: 1, distance: 0, easing: { x1: 0, y1: 1, x2: 1, y2: 1 } }, { seconds: 2, distance: 4 },
  ];
  assert.equal(certify(keys, ball(2.5, 0.25)).type, "proof");
  assert.equal(certify(keys, ball(2.5)).type, "violation");
});

// A step holds the first key and appears at the next one. Nothing between them
// is passed, and the place it appears at counts from that instant on.
test("checks a jump at both of its places and not between them", (): void => {
  const keys: readonly IKey[] = [{ seconds: 1, distance: 0, easing: "step" }, { seconds: 2, distance: 4 }];
  assert.equal(certify(keys, ball(2)).type, "proof");
  assert.equal(certify(keys, ball(4)).type, "proof");
  assert.equal(certify(keys, ball(4), { terminal: true }).type, "violation");
  assert.equal(certify(keys, ball(4), { end: 3 }).type, "violation");
  assert.equal(certify(keys, ball(2), { end: 3 }).type, "proof");
});

// The chords that measure a curve may each stand a millimetre off it. A gap of
// 1 mm beyond the radius is then left open, and one of 5 mm is proved.
test("leaves a gap open that is smaller than the error of a curved path", (): void => {
  const keys: readonly IKey[] = [{ seconds: 1, distance: 0 }, { seconds: 2, distance: 4 }];
  assert.equal(certify(keys, ball(2, 0.201)).type, "proof");
  assert.equal(certify(keys, ball(2, 0.201), { smooth: true }).type, "undecided");
  assert.equal(certify(keys, ball(2, 0.205), { smooth: true }).type, "proof");
});
