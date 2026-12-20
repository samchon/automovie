import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareProjections } from "./prepareProjections";
import type { IRetainedProps } from "./retainedProps";

test("a stationary drive reads its own sites without sampling unrelated actors", () => {
  let reads: number = 0;
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const props: IRetainedProps = {
    declarations: [{ id: "dial", frame, points: {} }], sites: new Map(),
    drives: {
      has: (id) => id === "dial", crankRadius: () => undefined, station: () => undefined,
      bound: () => null, pose: () => undefined,
      at: (_id, site, instant) => site === "pointer"
        ? { ...frame, position: { ...frame.position, y: instant.filmSecond } } : frame,
    },
  };
  const reader = prepareProjections({ contacts: [], custody: [], interactions: [] }, props, () => {
    ++reads;
    return { success: false, value: null, errors: [] };
  }, (instant) => instant.filmSecond <= 1);
  for (const filmSecond of [1, 0, 0.5]) {
    const result = reader.prop("dial", { filmSecond }, "pointer");
    assert.ok(result.success && result.value.position.y === filmSecond);
  }
  assert.ok(!reader.prop("dial", { filmSecond: 2 }).success);
  assert.equal(reads, 0);
});
