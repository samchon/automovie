import type { IAutoMovieResolvedFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { writeBoom } from "../test/writeBoom";
import { sourcePress } from "./sourcePress";

describe("Pressure at a site", (): void => {
  test("a brief unresolved press names its pass and leaves the other times unloaded", (): void => {
    const given = writeBoom(30);
    const frame: IAutoMovieResolvedFrame = {
      type: "fixed", body: 0, link: 0, site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const interval = { start: 0.005, end: 0.013 };
    const relation = {
      a: frame, b: { ...frame, body: 1 }, interval, lead: -1,
      statement: { path: ["unresolved"], passes: [3] },
    };
    const motion = { ...given.motion, relations: [relation] };
    const press = sourcePress(createContext({ ...given, motion }, null), motion.relations, { start: 0, end: 1 });
    assert.deepEqual(press.cuts, [interval.start, interval.end]);
    const open = { type: "open", missing: "staging relation unresolved#3", halve: false };
    assert.deepEqual(press.read(interval.start, "right"), open);
    assert.deepEqual(press.read(interval.end, "left"), open);
    assert.deepEqual(press.enclose(interval.start, interval.end, null), open);
    for (const value of [press.read(interval.start, "left"), press.read(interval.end, "right")]) {
      assert.ok(value.type === "range");
      assert.equal(value.first, 0);
    }
  });
});
