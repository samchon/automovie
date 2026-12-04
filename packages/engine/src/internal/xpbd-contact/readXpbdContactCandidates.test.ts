import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

type IXpbdContactCandidate = Parameters<typeof readXpbdContactCandidates>[0][number];

describe("readXpbdContactCandidates", () => {
  it("orders closed-boundary pairs by creation and skips ineligible owners", () => {
    const awake = { dynamic: true };
    const colliders: IXpbdContactCandidate[] = [
      collider(awake, vector(3, 0, 0), vector(4, 1, 1)),
      collider({ dynamic: false }, vector(1, 1, 0), vector(3, 2, 1)),
      collider({ dynamic: false }, vector(2, 1, 0), vector(3, 2, 1)),
      collider(awake, vector(2, 1, 0), vector(3, 2, 1)),
      collider({ dynamic: true }, vector(3, 0, 1), vector(4, 1, 2)),
      collider({ dynamic: true }, vector(3, 0, 2.25), vector(4, 1, 3.25)),
    ];
    const expected: [number, number][] = [
      [0, 1],
      [0, 2],
      [0, 4],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [3, 4],
    ];
    assert.deepEqual(decode(colliders), expected);
  });

  for (const axis of ["y", "z"] as const)
    it(`finds every touching pair in separate ${axis.toUpperCase()} slabs that overlap on X`, () => {
      const count: number = 18;
      const colliders: IXpbdContactCandidate[] = Array.from(
        { length: 2 * count },
        (_: unknown, i: number): IXpbdContactCandidate => {
          const start: number =
            3 * (count - 1 - (i % count)) + (i < count ? 0 : 1);
          return collider(
            { dynamic: i < count },
            { ...vector(0, 0, 0), [axis]: start },
            { ...vector(1, 1, 1), [axis]: start + 1 },
          );
        },
      );
      // Each slab contributes one touching pair and has a full gap to the next.
      const expected: [number, number][] = Array.from(
        { length: count },
        (_: unknown, i: number): [number, number] => [i, count + i],
      );
      assert.deepEqual(decode(colliders), expected);
    });

  it("rereads bounds and activation without changing a prior result", () => {
    const body = { dynamic: false };
    const origin = vector(0, 0, 0);
    const one = vector(1, 1, 1);
    const placed: IAutoMoviePhysicalShapeBounds.IResult = { min: origin, max: one };
    const colliders: IXpbdContactCandidate[] = [
      collider({ dynamic: false }, origin, one),
      { body, bounds: () => placed },
    ];

    assert.deepEqual(readXpbdContactCandidates(colliders), []);
    body.dynamic = true;
    const touching: number[] = readXpbdContactCandidates(colliders);
    assert.deepEqual(touching, [1]);

    placed.min = vector(2, 0, 0);
    placed.max = vector(3, 1, 1);
    assert.deepEqual(readXpbdContactCandidates(colliders), []);
    assert.deepEqual(touching, [1]);
  });
});

function collider(
  body: IXpbdContactCandidate["body"],
  min: IAutoMovieVector3,
  max: IAutoMovieVector3,
): IXpbdContactCandidate {
  return { body, bounds: () => ({ min, max }) };
}

function decode(
  colliders: readonly IXpbdContactCandidate[],
): [number, number][] {
  return readXpbdContactCandidates(colliders).map(
    (pair: number): [number, number] => [
      Math.floor(pair / colliders.length),
      pair % colliders.length,
    ],
  );
}

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
