import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { admitFollows } from "./admitFollows";

const affordance = (value: object): IAutoMovieAffordance => value as IAutoMovieAffordance;

// A door in [0, 90]; the follower's range is [0, travel].
const door = affordance({ id: "door", kind: "hinge", travel: 90 });

const paths = (follows: object, own: object = {}, others: IAutoMovieAffordance[] = [door]): string[] => {
  const follower = affordance({ id: "latch", kind: "knob", travel: 45, follows, ...own });
  const byId = new Map<string, IAutoMovieAffordance>([...others, follower].map((a): [string, IAutoMovieAffordance] => [a.id, a]));
  const out = new AutoMovieEngineViolationCollector();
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

  test("only an articulation follows, and only another articulation", (): void => {
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0.5 }, { kind: "seat" }), ["$f"]);
    assert.deepEqual(paths({ id: "gone", type: "ratio", ratio: 0.5 }), ["$f.id"]);
    assert.deepEqual(paths({ id: "latch", type: "ratio", ratio: 0.5 }), ["$f.id"]);
    assert.deepEqual(paths({ id: "seat", type: "ratio", ratio: 0.5 }, {}, [affordance({ id: "seat", kind: "seat" })]), ["$f.id"]);
  });

  test("a coupling that drives the follower past its range is refused once", (): void => {
    // 90 * 1 = 90 exceeds the latch's 45, and so would every larger output.
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 1 }), ["$f"]);
  });

  test("a reversible coupling needs an invertible map", (): void => {
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0, reversible: true }), ["$f.reversible"]);
  });

  test("an endless leader drives a bounded follower only through a zero ratio", (): void => {
    const crank = affordance({ id: "crank", kind: "crank" });
    assert.deepEqual(paths({ id: "crank", type: "ratio", ratio: 2 }, {}, [crank]), ["$f.ratio"]);
    assert.deepEqual(paths({ id: "crank", type: "ratio", ratio: 0 }, {}, [crank]), []);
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

  test("a follows chain that returns to the follower is refused", (): void => {
    const loop = affordance({ id: "door", kind: "hinge", travel: 90, follows: { id: "latch", type: "ratio", ratio: 1 } });
    assert.deepEqual(paths({ id: "door", type: "ratio", ratio: 0.5 }, {}, [loop]), ["$f.id"]);
  });
});
