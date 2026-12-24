import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieAffordanceJoint } from "@automovie/interface";

import { admitFollows } from "./admitFollows";

const affordance = (value: object): IAutoMovieAffordance => value as IAutoMovieAffordance;

// A door in [0, 90]; the follower's range is [0, travel].
const door = affordance({ id: "door", kind: "hinge", travel: 90 });

const paths = (follows: object, own: object = {}, others: IAutoMovieAffordance[] = [door]): string[] => {
  const follower = { id: "latch", kind: "hinge", travel: 45, follows, ...own } as unknown as IAutoMovieAffordanceJoint;
  const byId = new Map<string, IAutoMovieAffordance>([...others, follower].map((a): [string, IAutoMovieAffordance] => [a.id, a]));
  const out = new AutoMovieGeometryViolationCollector();
  admitFollows(follower, byId, "$f", out);
  return out.items.map((item) => item.path);
};

describe("admitFollows", (): void => {
  test("a ratio or table that keeps the follower in range is admitted", (): void => {
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0.5, reversible: true }), []);
    assert.deepEqual(
      paths({ id: "door", type: "table", table: [{ leader: 0, follower: 0 }, { leader: 45, follower: 45 }, { leader: 90, follower: 0 }] }),
      [],
    );
  });

  test("a joint follows only another joint", (): void => {
    assert.deepEqual(paths({ id: "gone", type: "ratio", ratio: 0.5 }), ["$f.id"]);
    assert.deepEqual(paths({ id: "latch", type: "ratio", ratio: 0.5 }), ["$f.id"]);
    assert.deepEqual(paths({ id: "seat", type: "ratio", ratio: 0.5 }, {}, [affordance({ id: "seat" })]), ["$f.id"]);
  });

  test("a coupling that drives the follower past its range is refused once", (): void => {
    // 90 * 1 = 90 exceeds the latch's 45, and so would every larger output.
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 1 }), ["$f"]);
  });

  test("a reversible coupling needs an invertible map", (): void => {
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0, reversible: true }), ["$f.reversible"]);
  });

  test("an endless leader drives a bounded follower only through a zero ratio", (): void => {
    const arm = affordance({ id: "arm", kind: "hinge", endless: true });
    assert.deepEqual(paths({ id: "arm", type: "ratio", ratio: 2 }, {}, [arm]), ["$f.ratio"]);
    assert.deepEqual(paths({ id: "arm", type: "ratio", ratio: 0 }, {}, [arm]), []);
  });

  test("a table rises strictly, has two rows and spans the leader's range", (): void => {
    assert.deepEqual(
      paths({ id: "door", type: "table", table: [{ leader: 0, follower: 0 }, { leader: 0, follower: 1 }] }),
      ["$f.table[1].leader"],
    );
    assert.deepEqual(paths({ id: "door", type: "table", table: [{ leader: 0, follower: 0 }] }), ["$f.table"]);
    assert.deepEqual(
      paths({ id: "door", type: "table", table: [{ leader: 0, follower: 0 }, { leader: 60, follower: 10 }] }),
      ["$f.table"],
    );
  });

  test("each term of a sum is checked at its own place, and the sum may ask for more than the follower's range", (): void => {
    const lid = affordance({ id: "lid", kind: "hinge", travel: 90 });
    const sum = (...terms: object[]): string[] => paths({ type: "sum", terms }, {}, [door, lid]);
    assert.deepEqual(sum({ type: "ratio", id: "door", ratio: 0.5 }, { type: "ratio", id: "lid", ratio: 1 }), []);
    assert.deepEqual(
      sum({ type: "ratio", id: "gone", ratio: 1 }, { type: "table", id: "lid", table: [{ leader: 0, follower: 0 }, { leader: 60, follower: 1 }] }),
      ["$f.terms[0].id", "$f.terms[1].table"],
    );
    assert.deepEqual(sum(), ["$f.terms"]);
    assert.deepEqual(sum({ type: "ratio", id: "door", ratio: 0.5, times: "lid" }), []);
    assert.deepEqual(sum({ type: "ratio", id: "door", ratio: 0.5, times: "gone" }), ["$f.terms[0].times"]);
  });

  test("a follows chain that returns to the follower is refused", (): void => {
    const loop = affordance({ id: "door", kind: "hinge", travel: 90, follows: { id: "latch", type: "ratio", ratio: 1 } });
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0.5 }, {}, [loop]), ["$f.id"]);
    const out = new AutoMovieGeometryViolationCollector();
    const latch = affordance({ id: "latch", kind: "hinge", travel: 45, follows: { id: "door", type: "ratio", ratio: 0.5 } });
    admitFollows(latch as IAutoMovieAffordanceJoint, new Map([["door", loop], ["latch", latch]]), "$f", out);
    assert.match(JSON.stringify(out.items), /latch.*returns to itself through .*door/);
  });
});
