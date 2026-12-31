import assert from "node:assert/strict";
import { test } from "vitest";

import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { carriedBy } from "./carriedBy";

test("a stack listed from its top reads each holder once and stops at a fixed body", (): void => {
  const rig = createBlockRig({ id: "box", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  for (const depth of [8, 16]) {
    const bodies = Array.from({ length: depth + 3 }, (_, index) => ({
      id: `box${index}`, rig, fixed: index === depth + 1,
    }));
    const { staging, numbers } = stateBodies({
      bodies,
      statements: bodies.slice(1).map(({ id }, index) =>
        meetAt(id + "held", spanOf(atMoment("start")), onBody(bodies[index]!.id), onBody(id))),
    });
    let reads: number = 0;
    const holders = bodies.slice(1).map(({ id }, index) => {
      const holder: number = numbers.get(id + "held")!;
      return {
        get body(): number { ++reads; return index + 1; },
        phase: 0, holder, relations: Int32Array.of(holder),
      };
    }).reverse();
    assert.deepEqual(carriedBy({ staging, holders }, [0], 0), Array.from({ length: depth }, (_, index) => index + 1));
    assert.equal(reads, holders.length);
    assert.deepEqual(carriedBy({ staging, holders }, [0], 1), []);
  }
});
