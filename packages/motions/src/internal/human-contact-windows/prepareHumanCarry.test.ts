import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { FADE } from "../action-placement/human-segment-clock/FADE";

import { prepareHumanCarry } from "./prepareHumanCarry";

type IHeld = IAutoMovieMotionHumanSegment.IHeld;

/**
 * A carrier segment that drives the given hands through contacts, entered by
 * default after every hold here ends.
 */
function carrier(
  drives: readonly ("left" | "right")[],
  end: number = 30,
  entryTime: number = 20,
):Parameters<typeof prepareHumanCarry>[1] {
  return {
    entry: { id: "carrier" },
    motion: { tracks: [], contacts: drives.map((side) => ({ part: `${side}Hand` })) },
    end,
    entryTime,
  } as unknown as Parameters<typeof prepareHumanCarry>[1];
}

/** A hold left by an earlier action that ends at `sourceEnd`. */
function hold(
  prop: string,
  side: "left" | "right",
  start: number,
  end: number,
  sourceEnd: number | undefined,
  riding: boolean = false,
): IHeld {
  return {
    prop,
    side,
    start,
    end,
    ...(riding ? { riding: true } : {}),
    ...(sourceEnd === undefined ? {} : { source: { entry: { id: `source of ${prop}` }, end: sourceEnd } }),
  } as unknown as IHeld;
}

/** The same hold whose every field read is counted. */
function counted(held: IHeld): { held: IHeld; reads: () => number } {
  let reads: number = 0;
  const proxy: IHeld = new Proxy(held, {
    get(target: IHeld, key: string | symbol): unknown {
      ++reads;
      return Reflect.get(target, key);
    },
  });
  return { held: proxy, reads: (): number => reads };
}

function props(held: readonly IHeld[]): string[] {
  return held.map(({ prop }) => (prop as unknown as string));
}

describe("prepareHumanCarry", () => {
  test("carries holds in free hands once captured, and none in a driven hand", () => {
    const at = prepareHumanCarry(
      [hold("cup", "left", 1, 8, 2), hold("bag", "right", 1, 8, 2)],
      carrier(["right"]),
    );
    assert.deepEqual(props(at(1.5)), [], "before its source action ends");
    assert.deepEqual(props(at(3)), ["cup"]);
    assert.deepEqual(props(at(8)), [], "half-open at the hold's end");
  });

  test("lets an earlier riding hold keep its hand through its takeover fade", () => {
    const at = prepareHumanCarry(
      [hold("lantern", "left", 0, 4, 0.5, true), hold("cup", "left", 2, 9, 1)],
      carrier([]),
    );
    assert.deepEqual(props(at(3)), ["lantern"], "the riding hold blocks the later one");
    assert.deepEqual(props(at(4 + FADE / 2)), ["lantern"], "inside the fade");
    assert.deepEqual(props(at(4 + FADE)), ["cup"], "half-open at the fade's end");
  });

  test("blocks later holds in a riding hold's hand only", () => {
    const at = prepareHumanCarry(
      [
        hold("rope", "right", 0, 6, 0.5, true),
        hold("cup", "right", 0, 9, 0.5),
        hold("pen", "left", 0, 9, 0.5),
      ],
      carrier([]),
    );
    assert.deepEqual(props(at(1)), ["rope", "pen"]);
    // A non-riding hold never blocks.
    const plain = prepareHumanCarry(
      [hold("cup", "right", 0, 9, 0.5), hold("pen", "right", 0, 9, 0.5)],
      carrier([]),
    );
    assert.deepEqual(props(plain(1)), ["cup", "pen"]);
  });

  test("captures at the carrier's own second only from a source that ends before it", () => {
    const early = prepareHumanCarry([hold("cup", "left", 0, 9, 2)], carrier([], 10));
    assert.deepEqual(props(early(2)), ["cup"], "closed at the capture instant");
    const late = prepareHumanCarry([hold("cup", "left", 0, 20, 12)], carrier([], 10));
    assert.deepEqual(props(late(12)), [], "open at the capture instant");
    assert.deepEqual(props(late(12.5)), ["cup"]);
    const initial = prepareHumanCarry([hold("cup", "left", 0, 9, undefined)], carrier([]));
    assert.deepEqual(props(initial(0)), ["cup"], "a hold from the film's start");
  });

  test("keeps a hold the carrier enters before it ends for the carrier's whole span", () => {
    const at = prepareHumanCarry([hold("cup", "left", 0, 3, 0.5)], carrier([], 10, 1));
    assert.deepEqual(props(at(7)), ["cup"]);
  });

  test("carries a hold the carrier took over only to keep its prop in the hand", () => {
    const entry = { id: "work" };
    function keeper(
      motion: { tracks: readonly object[]; contacts: readonly object[] },
    ): Parameters<typeof prepareHumanCarry>[1] {
      return { entry, motion, end: 3, entryTime: 1.5 } as unknown as Parameters<
        typeof prepareHumanCarry
      >[1];
    }
    const grip = (prop: string): object => ({
      part: "rightHand",
      kind: "grip",
      support: { kind: "prop", subject: prop },
    });
    const taken = (): IHeld =>
      ({ ...hold("tool", "right", 0.5, 1.5, 1.5), takenBy: entry }) as unknown as IHeld;
    const kept = prepareHumanCarry(
      [taken()],
      keeper({ tracks: [{ type: "limb", limb: "rightHand" }], contacts: [grip("tool")] }),
    );
    assert.deepEqual(props(kept(1.4)), [], "before its capture");
    assert.deepEqual(props(kept(2.9)), ["tool"], "through the keeping action");
    const moved = prepareHumanCarry(
      [taken()],
      keeper({ tracks: [{ type: "limb", limb: "rightArm" }], contacts: [grip("tool")] }),
    );
    assert.deepEqual(props(moved(2.9)), [], "an action that writes the arm carries it");
    const other = prepareHumanCarry(
      [taken()],
      keeper({ tracks: [], contacts: [grip("tool"), grip("rail")] }),
    );
    assert.deepEqual(props(other(2.9)), [], "a hand put on anything else is driven");
  });

  test("reads no hold while sampling, in any order", () => {
    const holds = [
      counted(hold("lantern", "left", 0, 4, 0.5, true)),
      counted(hold("cup", "left", 2, 9, 1)),
      counted(hold("pen", "right", 0, 9, 0.5)),
    ];
    const at = prepareHumanCarry(
      holds.map(({ held }) => held),
      carrier([]),
    );
    const prepared: number = holds.reduce((sum, { reads }) => sum + reads(), 0);
    const [lantern, cup, pen] = holds.map(({ held }) => held);
    // Compared by identity, so only the selector can read a field.
    const expected: ReadonlyMap<number, readonly IHeld[]> = new Map([
      [1, [lantern!, pen!]],
      [3, [lantern!, pen!]],
      [4.1, [lantern!, pen!]],
      [5, [cup!, pen!]],
      [9.5, []],
    ]);
    for (const t of [1, 3, 4.1, 5, 9.5, 5, 4.1, 3, 1, 3, 9.5, 1, 5]) {
      const got: readonly IHeld[] = at(t);
      assert.equal(got.length, expected.get(t)!.length, `count at ${t} s`);
      got.forEach((held: IHeld, i: number): void =>
        assert.ok(held === expected.get(t)![i], `hold ${i} at ${t} s`),
      );
    }
    assert.equal(
      holds.reduce((sum, { reads }) => sum + reads(), 0),
      prepared,
      "selection reads no hold field",
    );
  });
});
