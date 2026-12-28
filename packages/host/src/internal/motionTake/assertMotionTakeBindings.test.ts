import type { IMotionTakeBindings } from "./IMotionTakeBindings";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { assertMotionTakeBindings } from "./assertMotionTakeBindings";

/** A source holding only what the check reads: bindings, human inputs and a branch suffix. */
function source(props: {
  bindings?: IMotionTakeBindings["bindings"][number][];
  human?: object;
  suffix?: unknown;
}): IMotionTakeBindings {
  return {
    bindings: props.bindings ?? [],
    declarations: { human: props.human ?? {}, suffix: props.suffix },
  };
}

function bind(
  id: string,
  value: (...args: never[]) => unknown,
): IMotionTakeBindings["bindings"][number] {
  return { id, value };
}

/** Human inputs whose one performer-free input `hero` also carries the given author data. */
function hero(data: object): object {
  return { hero: Object.assign({ performers: [] }, data) };
}

describe("assertMotionTakeBindings", () => {
  test("checks callable inputs of the trusted continuation", () => {
    assert.throws(() => assertMotionTakeBindings({
      ...source({}), branch: { staging: { bodies: [{ invoke: () => 1 }] } },
    }), /branch\.staging\.bodies\.0\.invoke/);
  });

  test("admits owner data whose every callable is a named binding, wherever it sits", () => {
    const sway = (): number => 1;
    const lean = (): number => 2;
    const nested = {
      cue: { at: [0, { play: sway }] },
      set: new Set([lean]),
      map: new Map([["k", sway]]),
    };
    assert.doesNotThrow(() =>
      assertMotionTakeBindings(
        source({
          bindings: [bind("motions:sway", sway), bind("motions:lean", lean)],
          human: hero({ data: nested }),
          suffix: { plays: [lean] },
        }),
      ),
    );
  });

  test("refuses an unbound callable and names its field", () => {
    const sway = (): number => 1;
    const opaque = (): number => 1;
    const cases: [object, unknown, string][] = [
      [hero({ cue: { play: opaque } }), undefined, "declarations.human.hero.cue.play"],
      [hero({ cues: [sway, opaque] }), undefined, "declarations.human.hero.cues.1"],
      // A map yields its entries as [key, value] pairs.
      [
        hero({ cues: new Map([["k", opaque]]) }),
        undefined,
        "declarations.human.hero.cues[].1",
      ],
      [{}, { plays: [opaque] }, "declarations.suffix.plays.0"],
    ];
    for (const [human, suffix, field] of cases)
      assert.throws(
        () =>
          assertMotionTakeBindings(
            source({ bindings: [bind("motions:sway", sway)], human, suffix }),
          ),
        { message: `take-provider: opaque provider at ${field}` },
      );
  });

  test("writes the name of a field only for a refusal", () => {
    const opaque = (): number => 1;
    const plays: unknown[] = Array.from({ length: 200 }, (_: unknown, at: number) => ({
      at, weights: [0.5, at],
    }));
    const text = vi.spyOn(globalThis, "String");
    try {
      assertMotionTakeBindings(source({ human: hero({ plays }) }));
      assert.equal(text.mock.calls.length, 0);
      plays.push({ play: opaque });
      assert.throws(
        () => assertMotionTakeBindings(source({ human: hero({ plays }) })),
        { message: "take-provider: opaque provider at declarations.human.hero.plays.200.play" },
      );
      assert.ok(text.mock.calls.length > 0);
    } finally {
      text.mockRestore();
    }
  });

  test("refuses an accessor without calling it", () => {
    let called: boolean = false;
    const data: object = Object.defineProperty({}, "lazy", {
      enumerable: true,
      get: (): number => {
        called = true;
        return 1;
      },
    });
    assert.throws(
      () => assertMotionTakeBindings(source({ human: hero({ data }) })),
      {
        message: "take-provider: opaque accessor at declarations.human.hero.data.lazy",
      },
    );
    assert.equal(called, false);
  });

  test("refuses a binding that is not callable or names a package install", () => {
    for (const binding of [
      { id: "motions:value", value: 1 },
      bind("npm:left-pad", (): void => {}),
      bind("install:thing", (): void => {}),
    ])
      assert.throws(
        () => assertMotionTakeBindings(source({ bindings: [binding] })),
        {
          message: `take-provider: invalid binding ${binding.id}`,
        },
      );
  });

  test("skips typed arrays and repeated objects, but walks symbol keys", () => {
    const opaque = (): number => 1;
    const body = { id: "person" };
    const cyclic: Record<string, unknown> = { samples: new Float32Array(4) };
    cyclic.self = cyclic;
    const input = { performers: [{ body }], body, data: cyclic };
    assert.doesNotThrow(() =>
      assertMotionTakeBindings(source({ human: { hero: input } })),
    );
    const symbol: unique symbol = Symbol("hidden");
    assert.throws(
      () =>
        assertMotionTakeBindings(source({ human: hero({ [symbol]: opaque }) })),
      {
        message: "take-provider: opaque provider at declarations.human.hero.Symbol(hidden)",
      },
    );
  });
});
