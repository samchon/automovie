import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";
import { assertMotionTakeBindings } from "./assertMotionTakeBindings";

type Binding = IAutoMovieCliMotionTakeSource["bindings"][number];

/** A source holding only what the check reads: bindings, human inputs and a branch suffix. */
function source(props: { bindings?: Binding[]; human?: object; suffix?: unknown }): IAutoMovieCliMotionTakeSource {
  return {
    bindings: props.bindings ?? [],
    human: props.human ?? {},
    ...(props.suffix === undefined ? {} : { branch: { suffix: props.suffix } }),
  } as unknown as IAutoMovieCliMotionTakeSource;
}

function bind(id: string, value: (...args: never[]) => unknown): Binding {
  return { id, version: "1.0.0", value };
}

describe("assertMotionTakeBindings", () => {
  test("admits owner data whose every callable is a named binding, wherever it sits", () => {
    const sway = (): number => 1;
    const lean = (): number => 2;
    const nested = { cue: { at: [0, { play: sway }] }, set: new Set([lean]), map: new Map([["k", sway]]) };
    assert.doesNotThrow(() =>
      assertMotionTakeBindings(
        source({
          bindings: [bind("motions:sway", sway), bind("motions:lean", lean)],
          human: { hero: { performers: [], data: nested } },
          suffix: { plays: [lean] },
        }),
      ),
    );
  });

  test("refuses an unbound callable and names its field", () => {
    const sway = (): number => 1;
    const opaque = (): number => 1;
    const cases: [object, unknown, string][] = [
      [{ hero: { performers: [], cue: { play: opaque } } }, undefined, "human.hero.cue.play"],
      [{ hero: { performers: [], cues: [sway, opaque] } }, undefined, "human.hero.cues.1"],
      // A map yields its entries as [key, value] pairs.
      [{ hero: { performers: [], cues: new Map([["k", opaque]]) } }, undefined, "human.hero.cues[].1"],
      [{}, { plays: [opaque] }, "branch.suffix.plays.0"],
    ];
    for (const [human, suffix, field] of cases)
      assert.throws(
        () => assertMotionTakeBindings(source({ bindings: [bind("motions:sway", sway)], human, suffix })),
        { message: `take-provider: opaque provider at ${field}` },
      );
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
    assert.throws(() => assertMotionTakeBindings(source({ human: { hero: { performers: [], data } } })), {
      message: "take-provider: opaque accessor at human.hero.data.lazy",
    });
    assert.equal(called, false);
  });

  test("refuses a binding that is not callable or names a package install", () => {
    for (const binding of [
      { id: "motions:value", version: "1", value: 1 as never },
      bind("npm:left-pad", (): void => {}),
      bind("install:thing", (): void => {}),
    ])
      assert.throws(() => assertMotionTakeBindings(source({ bindings: [binding] })), {
        message: `take-provider: invalid binding ${binding.id}`,
      });
  });

  test("skips performer bodies, typed arrays and repeated objects, but walks symbol keys", () => {
    const opaque = (): number => 1;
    const body = { reader: opaque };
    const cyclic: Record<string, unknown> = { samples: new Float32Array(4) };
    cyclic.self = cyclic;
    assert.doesNotThrow(() =>
      assertMotionTakeBindings(source({ human: { hero: { performers: [{ body }], body, data: cyclic } } })),
    );
    const symbol: unique symbol = Symbol("hidden");
    assert.throws(() => assertMotionTakeBindings(source({ human: { hero: { performers: [], [symbol]: opaque } } })), {
      message: "take-provider: opaque provider at human.hero.Symbol(hidden)",
    });
  });
});
