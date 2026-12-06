import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareResolveContactEvents } from "./prepareResolveContactEvents";

type IWeapon = IAutoMovieResolveContactEvents.IWeapon;
type IBody = IAutoMovieResolveContactEvents.IBody;

/** A 0.1 m sphere weapon at a fixed point, its id and owner reads counted. */
function still(
  id: string,
  owner: string,
  at: IAutoMovieVector3,
  reads: { id: number; owner: number },
): IWeapon {
  return {
    get id(): string {
      ++reads.id;
      return id;
    },
    get owner(): string {
      ++reads.owner;
      return owner;
    },
    radius: 0.1,
    position: () => at,
  };
}

/** A body whose signed distance is a half-space's, `x ≥ wall` when `facing` is 1. */
function wall(
  id: string,
  x: number,
  facing: 1 | -1,
  carried?: string,
): IBody {
  return {
    id,
    distance: (point: IAutoMovieVector3): number => facing * (x - point.x),
    ...(carried === undefined ? {} : { carried: (): string => carried }),
  };
}

/**
 * The fist of `a` moves along +x at 1 m/s from x = -1 into body `b`, the
 * half-space x ≥ 0, which carries `count` still weapons far from `a` and
 * names the last placed of them as the one met.
 */
function mutual(count: number): {
  readonly resolve: (start: number, end: number) => IAutoMovieResolveContactEvents.IEvent[];
  readonly others: { id: number; owner: number };
  readonly named: { id: number; owner: number };
} {
  const others = { id: 0, owner: 0 };
  const named = { id: 0, owner: 0 };
  const carried: string = `b-${String(count - 1).padStart(2, "0")}`;
  const weapons: IWeapon[] = [
    {
      id: "a-fist",
      owner: "a",
      radius: 0.1,
      position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0 }),
    },
    ...Array.from({ length: count }, (_, k: number): IWeapon => {
      const id: string = `b-${String(k).padStart(2, "0")}`;
      return still(id, "b", { x: 5, y: 0, z: 0 }, id === carried ? named : others);
    }),
  ];
  // Body `a` is the half-space x ≤ -10, out of reach of b's still weapons.
  const bodies: IBody[] = [wall("a", -10, -1), wall("b", 0, 1, carried)];
  return { resolve: prepareResolveContactEvents({ weapons, bodies, step: 0.05 }), others, named };
}

describe("prepareResolveContactEvents admission", () => {
  test("reads each weapon id a fixed number of times however many weapons there are", () => {
    function reads(count: number): number {
      let read: number = 0;
      const weapons: IWeapon[] = Array.from(
        { length: count },
        (_, index: number): IWeapon => ({
          get id(): string {
            ++read;
            return `weapon-${index}`;
          },
          owner: "fighter",
          radius: 0.1,
          start: index,
          group: `group-${index % 3}`,
          position: () => ({ x: 0, y: 0, z: 0 }),
        }),
      );
      prepareResolveContactEvents({ weapons, bodies: [], step: 0.1 });
      return read;
    }
    assert.equal(reads(64), 2 * reads(32));
  });

  test("reads no weapon owner while preparing, however many bodies there are", () => {
    function reads(bodies: number): number {
      const counted = { id: 0, owner: 0 };
      prepareResolveContactEvents({
        weapons: Array.from({ length: 8 }, (_, k: number) =>
          still(`w-${k}`, `body-${k % bodies}`, { x: k, y: 0, z: 0 }, counted),
        ),
        bodies: Array.from({ length: bodies }, (_, k: number) => wall(`body-${k}`, 0, 1)),
        step: 0.1,
      });
      return counted.owner;
    }
    assert.deepEqual([reads(1), reads(16)], [0, 0]);
  });

  test("refuses the first repeated id in input order, after earlier weapons' own refusals", () => {
    const weapon = (id: string, patch: Partial<IWeapon> = {}): IWeapon => ({
      id,
      owner: "fighter",
      radius: 0.1,
      position: () => ({ x: 0, y: 0, z: 0 }),
      ...patch,
    });
    const prepare = (weapons: IWeapon[]): unknown =>
      prepareResolveContactEvents({ weapons, bodies: [], step: 0.1 });
    assert.throws(() => prepare([weapon("a"), weapon("b"), weapon("b"), weapon("a")]), {
      message: "Repeated contact weapon b",
    });
    assert.throws(() => prepare([weapon("a"), weapon("b", { start: 1, end: 0 }), weapon("a")]), {
      message: "Contact weapon b has a live span that ends before it begins",
    });
    assert.throws(() => prepare([weapon("a"), weapon("a", { start: 1, end: 0 })]), {
      message: "Repeated contact weapon a",
    });
  });
});

describe("prepareResolveContactEvents body preparation", () => {
  test("prepares each body once and again only after a stop of its own weapon", () => {
    const prepared: Record<string, number> = {};
    function counted(body: IBody): IBody {
      prepared[body.id] = 0;
      return {
        ...body,
        stopped: () => {
          ++prepared[body.id]!;
          return { distance: body.distance };
        },
      };
    }
    // Fist i starts 0.1 i m further back, so the three meet the wall x ≥ 0 in turn.
    const weapons: IWeapon[] = [0, 1, 2].map(
      (i: number): IWeapon => ({
        id: `a${i}-fist`,
        owner: `a${i}`,
        radius: 0.1,
        position: (t: number): IAutoMovieVector3 => ({ x: -1 - 0.1 * i + t, y: 0, z: 0 }),
      }),
    );
    const bodies: IBody[] = [
      ...[0, 1, 2].map((i: number): IBody => counted(wall(`a${i}`, -10, -1))),
      counted(wall("b", 0, 1)),
      counted(wall("far", 50, 1)),
      counted(wall("away", -50, -1)),
    ];
    const events: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies,
      step: 0.05,
    })(0, 2);
    assert.deepEqual(
      events.map(({ weapon, against }) => [weapon, against]),
      [["a0-fist", "b"], ["a1-fist", "b"], ["a2-fist", "b"]],
    );
    for (const [i, event] of events.entries())
      assert.ok(Math.abs(event.time - (0.9 + 0.1 * i)) <= 1e-9, `${event.time}`);
    // Four searches would prepare every body four times; only a stop's owner is prepared again.
    assert.deepEqual(prepared, { a0: 2, a1: 2, a2: 2, b: 1, far: 1, away: 1 });
  });
});

describe("prepareResolveContactEvents mutual stops", () => {
  test("stops the named carried weapon at the striker's second without reading the body's other weapons", () => {
    for (const count of [2, 16]) {
      const { resolve, others, named } = mutual(count);
      others.id = 0;
      const events: IAutoMovieResolveContactEvents.IEvent[] = resolve(0, 2);
      // The fist's 0.1 m sphere reaches x = 0 when -1 + t + 0.1 = 0.
      assert.equal(events.length, 2);
      assert.deepEqual(
        events.map(({ weapon, against }) => [weapon, against]),
        [
          ["a-fist", "b"],
          [`b-${String(count - 1).padStart(2, "0")}`, "a"],
        ],
      );
      assert.ok(Math.abs(events[0]!.time - 0.9) <= 1e-9, `${events[0]!.time}`);
      assert.equal(events[1]!.time, events[0]!.time);
      // The lookup by id reads none of the body's other weapons.
      assert.equal(others.id, 0, `count ${count}`);
      assert.ok(named.id >= 1);
    }
  });

  test("refuses a named weapon the met body does not carry, owned elsewhere or absent", () => {
    for (const name of ["a-fist", "missing"]) {
      const resolve = prepareResolveContactEvents({
        weapons: [
          {
            id: "a-fist",
            owner: "a",
            radius: 0.1,
            position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0 }),
          },
        ],
        bodies: [wall("a", -10, -1), wall("b", 0, 1, name)],
        step: 0.05,
      });
      assert.throws(() => resolve(0, 2), { message: `Body b carries no contact weapon ${name}` });
    }
  });
});

describe("prepareResolveContactEvents body frames", () => {
  test("composes a body once a grid second for every weapon and finds the same stops", () => {
    // Two fists 0.25 m apart in depth run into the wall x >= 0 together.
    const weapons: IWeapon[] = [0, 1].map(
      (i: number): IWeapon => ({
        id: `a${i}-fist`,
        owner: `a${i}`,
        radius: 0.1,
        position: (t: number): IAutoMovieVector3 => ({ x: -1 + t, y: 0, z: 0.25 * i }),
      }),
    );
    const owners: IBody[] = [wall("a0", -10, -1), wall("a1", -10, -1)];
    const plain: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies: [...owners, wall("b", 0, 1)],
      step: 0.05,
    })(0, 2);
    const seconds: number[] = [];
    let direct: number = 0;
    const framed: IBody = {
      id: "b",
      distance: (point: IAutoMovieVector3): number => {
        ++direct;
        return -point.x;
      },
      at: (t: number) => {
        seconds.push(t);
        return { distance: (point: IAutoMovieVector3): number => -point.x };
      },
    };
    const events: IAutoMovieResolveContactEvents.IEvent[] = prepareResolveContactEvents({
      weapons,
      bodies: [...owners, framed],
      step: 0.05,
    })(0, 2);
    assert.deepEqual(events, plain);
    assert.ok(seconds.length > 0);
    assert.equal(new Set(seconds).size, seconds.length);
    // Off-grid reads (the opening read and the bracket) still ask the body.
    assert.ok(direct > 0);
  });
});
