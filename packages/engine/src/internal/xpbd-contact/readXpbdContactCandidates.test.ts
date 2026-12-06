import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readXpbdContactCandidates } from "./readXpbdContactCandidates";

/** A candidate with the bounds its substep read for it. */
type IXpbdContactCandidate = Parameters<typeof readXpbdContactCandidates>[0][number] & {
  bounds(): IAutoMoviePhysicalShapeBounds.IResult;
};

/** The candidates of the colliders' bounds, each read once, as a substep reads them. */
function candidates(colliders: readonly IXpbdContactCandidate[]): number[] {
  return readXpbdContactCandidates(
    colliders,
    colliders.map((item: IXpbdContactCandidate) => item.bounds()),
  );
}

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

  it("equals the plain double loop over creation order on a crowded mixed scene", () => {
    const bodies = Array.from({ length: 70 }, (_, k: number) => ({ dynamic: k % 3 !== 0 }));
    const colliders: IXpbdContactCandidate[] = Array.from({ length: 200 }, (_, i: number) => {
      const x: number = 0.37 * ((i * 29) % 41);
      const y: number = 0.21 * ((i * 13) % 17);
      const z: number = 0.43 * ((i * 7) % 11);
      const size: number = 0.9 + 0.3 * ((i * 5) % 3);
      return collider(bodies[i % 70]!, vector(x, y, z), vector(x + size, y + size, z + size));
    });
    const n: number = colliders.length;
    const expected: number[] = [];
    for (let i: number = 0; i < n; ++i)
      for (let j: number = i + 1; j < n; ++j) {
        const a = colliders[i]!;
        const b = colliders[j]!;
        const p = a.bounds();
        const q = b.bounds();
        if (
          a.body !== b.body &&
          (a.body.dynamic || b.body.dynamic) &&
          p.min.x <= q.max.x && q.min.x <= p.max.x &&
          p.min.y <= q.max.y && q.min.y <= p.max.y &&
          p.min.z <= q.max.z && q.min.z <= p.max.z
        )
          expected.push(i * n + j);
      }
    assert.ok(expected.length > 100);
    assert.deepEqual(candidates(colliders), expected);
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

    assert.deepEqual(candidates(colliders), []);
    body.dynamic = true;
    const touching: number[] = candidates(colliders);
    assert.deepEqual(touching, [1]);

    placed.min = vector(2, 0, 0);
    placed.max = vector(3, 1, 1);
    assert.deepEqual(candidates(colliders), []);
    assert.deepEqual(touching, [1]);
  });

  it("pairs a single responder with touching bounds on either side in creation order", () => {
    const active = { dynamic: true };
    const passive = { dynamic: false };
    const origin = vector(0, 0, 0);
    const one = vector(1, 1, 1);
    const colliders: IXpbdContactCandidate[] = [
      collider(passive, vector(1, 0, 0), vector(2, 1, 1)),
      collider(passive, vector(0, 1.01, 0), vector(1, 2, 1)),
      collider(active, origin, one),
      collider(passive, vector(0, 0, -1), vector(1, 1, 0)),
      collider(passive, vector(-1, -1, 0), vector(0, 0, 1)),
      collider(passive, vector(0, 0, 1.01), vector(1, 1, 2)),
    ];
    assert.deepEqual(decode(colliders), [[0, 2], [2, 3], [2, 4]]);
  });

  it("checks one X interval per counterpart with a single responder", () => {
    const count = 256;
    const active = 180;
    let xReads = 0;
    const boundary = (value: number, edge: number): IAutoMovieVector3 => ({
      get x(): number {
        ++xReads;
        return value;
      },
      y: edge,
      z: edge,
    });
    const colliders = Array.from(
      { length: count },
      (_, index): IXpbdContactCandidate => {
        const x = 4 * ((73 * index) % count);
        const min = boundary(index === active ? 481 : x, 0);
        const max = boundary(index === active ? 484 : x + 1, 1);
        return collider({ dynamic: index === active }, min, max);
      },
    );
    // Slots 120 and 121 are bounds [480, 481] and [484, 485]; all others miss.
    assert.deepEqual(decode(colliders), [[177, active], [active, 184]]);
    assert.ok(
      xReads <= 4 * (count - 1),
      `one closed X-interval check per counterpart, saw ${xReads} reads`,
    );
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
  return candidates(colliders).map(
    (pair: number): [number, number] => [
      Math.floor(pair / colliders.length),
      pair % colliders.length,
    ],
  );
}

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
