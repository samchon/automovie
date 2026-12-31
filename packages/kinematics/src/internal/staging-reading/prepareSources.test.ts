import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment, IAutoMovieStagingAddress } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { mapStatement } from "./mapStatement";
import { prepareSources } from "./prepareSources";
import { statementBodyIds } from "./statementBodyIds";

const addressOf = (id: string): IAutoMovieStagingAddress => ({ path: [id], passes: [] });

const momentOf = (id: string | null, between: IAutoMovieResolvedMoment["between"] = null): IAutoMovieResolvedMoment =>
  ({ statement: id === null ? null : addressOf(id), side: "at", second: null, between, shift: 0 });

/** That one moment comes after another one, as a statement says it. */
const after = (from: number, to: number, id: string): IAutoMovieResolvedDuration =>
  ({ from, to, least: 0, most: Infinity, prefers: null, statement: addressOf(id), limit: null }) as IAutoMovieResolvedDuration;

const reading = (props: Pick<IReading, "bases" | "durations" | "moments" | "named">): IReading => props as IReading;

test("a moment hangs on what it was made from and on what its own statement places it after", (): void => {
  const sourcesOf = prepareSources(reading({
    moments: [
      momentOf("begin"), momentOf("rings"), momentOf("offset"), momentOf("share", { from: 0, to: 1, share: 0.5 }),
      momentOf("called"), momentOf("alone"),
    ],
    // The bell rings after the begin. That the lonely moment comes after the bell is said by the bell and not by it.
    durations: [after(0, 1, "rings"), after(1, 5, "rings")],
    bases: new Map([[2, 1]]),
    named: new Map([[4, 3]]),
  }));
  for (const [moment, sources] of [[0, [0]], [1, [0, 1]], [2, [0, 1, 2]], [3, [0, 1, 3]], [4, [0, 1, 3, 4]], [5, [5]]] as const)
    assert.deepEqual([...sourcesOf(moment)].sort((a, b) => a - b), sources);
});

test("moments that wait for each other are listed without an end", (): void => {
  const sourcesOf = prepareSources(reading({
    moments: [momentOf("one"), momentOf("other")], durations: [after(0, 1, "other"), after(1, 0, "one")], bases: new Map(), named: new Map(),
  }));
  assert.deepEqual([...sourcesOf(0)], [0, 1]);
  assert.deepEqual([...sourcesOf(1)], [1, 0]);
});

test.each([30, 60])("the bounds are looked through once for all moments, and a moment is listed once with %i moments", (count): void => {
  let looked: number = 0;
  const chain: readonly IAutoMovieResolvedDuration[] = Array.from({ length: count - 1 }, (_, index) => {
    const own: IAutoMovieResolvedDuration = after(index, index + 1, `${index + 1}`);
    return { ...own, get to(): number {
      ++looked;
      return own.to;
    } };
  });
  const sourcesOf = prepareSources(reading({
    moments: Array.from({ length: count }, (_, index) => momentOf(`${index}`)), durations: [...chain], bases: new Map(), named: new Map(),
  }));
  const once: number = looked;
  assert.ok(once > 0 && once <= chain.length, String(once));
  for (let moment: number = 0; moment < count; ++moment) assert.equal(sourcesOf(moment).size, moment + 1);
  assert.equal(looked, once);
  assert.equal(sourcesOf(7), sourcesOf(7));
});

test("RD4: mapStatement and statementBodyIds avoid cloning and ownKeys scans on read-only walks", (): void => {
  let ownKeysCalls: number = 0;
  const watch = <T extends object>(obj: T): T =>
    new Proxy(obj, {
      ownKeys(target) {
        ++ownKeysCalls;
        return Reflect.ownKeys(target);
      },
    });
  const frameA = watch({ type: "body" as const, body: "floor" });
  const frameB = watch({ type: "body" as const, body: "foot" });
  const hold = watch({
    x: watch({ type: "held" as const, value: 0 }),
    y: watch({ type: "held" as const, value: 0 }),
    z: watch({ type: "open" as const }),
  });
  const relation = watch({
    type: "relation" as const,
    id: "stand",
    during: watch({ type: "interval" as const, from: watch({ type: "instant" as const, id: "start" }), to: null }),
    meet: "frames" as const,
    a: frameA,
    b: frameB,
    hold,
  });

  // Unchanged mapStatement call must not clone records or trigger ownKeys scans when no refuse callback is passed.
  const visited: string[] = [];
  const same = mapStatement(relation, [], ({ field, segments, value }) => {
    visited.push(`${field.type}:${segments.join(".")}`);
    return value;
  });
  assert.equal(same, relation);
  assert.equal(ownKeysCalls, 0);
  assert.ok(visited.includes("frame:a"));
  assert.ok(visited.includes("frame:b"));
  assert.ok(visited.includes("directions:hold"));

  // Copy-on-write: changing one leaf copies only its path and preserves the original.
  const replaced = mapStatement(relation, [], ({ field, segments, value }) =>
    field.type === "frame" && segments[0] === "b"
      ? { type: "body" as const, body: "hand" }
      : value,
  );
  assert.notEqual(replaced, relation);
  assert.equal(replaced.a, frameA);
  assert.equal(replaced.hold, hold);
  assert.equal((replaced.b as { readonly body: string }).body, "hand");
  assert.equal(frameB.body, "foot");

  // statementBodyIds walks without cloning or ownKeys scans.
  ownKeysCalls = 0;
  const ids = statementBodyIds({
    node: relation as unknown as IReadingEntry["node"],
    inside: [],
  } as unknown as IReadingEntry);
  assert.deepEqual([...ids].sort(), ["floor", "foot"]);
  assert.equal(ownKeysCalls, 0);
});
