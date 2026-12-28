import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassLaid } from "./IMassLaid";
import { layMassCourse } from "./layMassCourse";
import { prepareLevelFrame } from "./prepareLevelFrame";

const zero = { x: 0, y: 0, z: 0 };
const world = {
  frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
  fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
};

/** A body with no base rides one or more other bodies throughout this interval. */
function borne(...leaders: IMassLaid[]): IMassLaid {
  return carried(leaders);
}

function carried(leaders: IMassLaid[]): IMassLaid {
  return layMassCourse({
    start: { place: zero, rate: zero }, end: null, wants: [], base: null,
    stretches: [{
      begin: 0, end: 1, law: "borne", joins: [], pushes: [], holders: [...leaders.keys()],
      source: { phase: 0, interval: { start: 0, end: 1 }, mass: 1, contacts: [], applied: [], inner: null },
    }],
  }, world, leaders, () => []);
}

test("captured holders keep their original way after a supporting group is laid again", () => {
  const floor = (direction: number): IMassLaid => ({
    seconds: [0, 1], stated: [0, 1],
    read: (second) => ({
      place: { ...zero, x: direction * second * second },
      rate: { ...zero, x: 2 * direction * second },
    }),
  });
  const first = floor(1);
  const second = floor(-1);
  const leaders = [first];
  const earlier = carried(leaders);
  leaders[0] = second;
  const later = carried(leaders);
  for (const t of [0.75, 0.25, 0.75]) {
    assert.deepEqual(earlier.read(t, "right"), first.read(t, "right"));
    assert.deepEqual(later.read(t, "right"), second.read(t, "right"));
    assert.deepEqual(borne(earlier, later).read(t, "right"), { place: zero, rate: zero });
  }
});

test.each([4, 8])("a stack of %i holders evaluates the bottom once per side and instant", (depth) => {
  let visits = 0;
  const floor: IMassLaid = {
    seconds: [0, 0.5, 1], stated: [0, 0.5, 1],
    read: (second, side) => {
      ++visits;
      const sign = second < 0.5 || (second === 0.5 && side === "left") ? 1 : -1;
      const elapsed = Math.min(second, 1 - second);
      const rise = elapsed * elapsed;
      const speed = sign * 2 * elapsed;
      return { place: { x: rise, y: 2 * rise, z: 3 * rise }, rate: { x: speed, y: 2 * speed, z: 3 * speed } };
    },
  };
  let top = floor;
  for (let n = 0; n < depth; ++n) top = borne(top);
  const diamond = borne(borne(top), borne(top));
  const counts: number[] = [];
  for (const course of [top, diamond])
    for (const [second, side] of [[0.375, "right"], [0.5, "right"], [0.5, "left"], [0.75, "left"]] as const) {
      const expected = floor.read(second, side);
      visits = 0;
      assert.deepEqual(course.read(second, side), expected);
      counts.push(visits);
    }
  assert.deepEqual(counts, Array(8).fill(1));
});
