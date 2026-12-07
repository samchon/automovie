import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { slotOf } from "./slotOf";

const FRAME = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const aff = (kind: IAutoMovieAffordance["kind"], load?: number): IAutoMovieAffordance =>
  ({
    id: `site-${kind}`,
    kind,
    frame: FRAME,
    extent: null,
    ...(load === undefined ? {} : { load }),
  }) as IAutoMovieAffordance;

describe("slotOf", (): void => {
  test("assigns occupant roles, capacities, and loads by affordance kind and returns null for unoccupied surfaces", (): void => {
    assert.deepEqual(slotOf(aff("seat", 120)), {
      site: "site-seat",
      roles: ["seat"],
      capacity: 1,
      load: 120,
    });
    assert.deepEqual(slotOf(aff("wheel")), {
      site: "site-wheel",
      roles: ["grip"],
      capacity: 2,
      load: Infinity,
    });
    assert.deepEqual(slotOf(aff("rein")), {
      site: "site-rein",
      roles: ["lead"],
      capacity: 2,
      load: Infinity,
    });
    assert.deepEqual(slotOf(aff("pedal")), {
      site: "site-pedal",
      roles: ["foot"],
      capacity: 1,
      load: Infinity,
    });
    assert.equal(slotOf(aff("surface")), null);
    assert.equal(slotOf(aff("hinge")), null);
  });
});
