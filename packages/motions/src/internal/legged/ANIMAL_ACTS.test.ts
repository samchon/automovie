import assert from "node:assert/strict";
import { test } from "vitest";

import { ANIMAL_ACTS } from "./ANIMAL_ACTS";

test("every animal act closes each foothold before a later stand of the same foot", (): void => {
  for (const [name, act] of Object.entries(ANIMAL_ACTS)) {
    const order = new Map<string, number>([["begin", 0], ...act.beats.map((beat, index) => [beat.name, index + 1] as const)]);
    for (const [foot, stands] of Object.entries(act.stands ?? {})) {
      let ended = -1;
      for (let index = 0; index < stands.length; ++index) {
        const { from = "begin", to = null } = stands[index]!;
        const start = order.get(from);
        assert.notEqual(start, undefined, `${name}.${foot}[${index}] from "${from}"`);
        assert.ok(start! >= ended, `${name}.${foot}[${index}] overlaps previous stand`);
        if (index < stands.length - 1) {
          assert.notEqual(to, null, `${name}.${foot}[${index}] stays open before next stand`);
          const stop = order.get(to!);
          assert.notEqual(stop, undefined, `${name}.${foot}[${index}] to "${to}"`);
          assert.ok(stop! > start!, `${name}.${foot}[${index}] has non-positive duration`);
          ended = stop!;
        }
      }
    }
  }
});
