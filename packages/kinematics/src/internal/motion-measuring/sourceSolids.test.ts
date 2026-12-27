import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createContext } from "./createContext";
import { sourceSolids } from "./sourceSolids";

test("reversing a distance reuses both shapes within a motion", () => {
  const body = (id: string, x: number): playStated.IBody => ({
    id, place: [x, 0, 0],
    rig: createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
  });
  const played = playStated({ end: 1, bodies: [body("left", 0), body("right", 1)], statements: [] });
  const context = createContext(played, null);
  const forms = new Set<unknown>();
  const prepare = context.prepareSolids;
  assert.ok(prepare);
  const counted: typeof context = {
    ...context,
    prepareSolids: (props) => {
      const answer = prepare(props);
      for (const row of answer.value.cores) for (const form of row) forms.add(form);
      return answer;
    },
  };
  const set = (index: number) => ({
    parts: [{ body: index, links: Int32Array.of(0), solids: new Int32Array() }], carried: false,
  });
  const interval = { start: 0, end: 1 };
  const read = (i: number, time: number) => sourceSolids(counted, set(i), set(1 - i), false, interval).read(time, "right");
  const first = read(0, 0);
  assert.equal(first.type, "range");
  assert.ok(first.type === "range" && Math.abs(first.least - 0.8) < 1e-12);
  assert.deepEqual(first, read(1, 0.5));
  assert.equal(forms.size, 2);
  const other = createContext(played, null);
  const again = sourceSolids(other, set(0), set(1), false, interval).read(0, "right");
  assert.deepEqual(again, first);
  const shifted = createContext(playStated({
    end: 1, bodies: [body("left", 0), body("right", 0.15)], statements: [],
  }), null);
  const overlap = sourceSolids(shifted, set(0), set(1), false, interval).read(0, "right");
  assert.ok(overlap.type === "range" && Math.abs(overlap.least + 0.05) < 1e-12);
});
