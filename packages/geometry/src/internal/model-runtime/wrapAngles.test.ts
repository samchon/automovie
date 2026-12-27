import assert from "node:assert/strict";
import { test } from "vitest";

import { wrapAngles } from "./wrapAngles";

test("each circular layer gains one thickness and turns a full circle from either end", (): void => {
  for (const thickness of [0, 0.125]) {
    const wrap = { along: 2, across: 2, thickness };
    // Three turns at radii 1 + t/2, 1 + 3t/2 and 1 + 5t/2.
    const length = Math.PI * (6 + 9 * thickness);
    const links = Array.from({ length: 17 }, (_, i) => ({ start: i * length / 17, bends: length / 17 }));
    for (const held of [0, 16]) {
      const turns = wrapAngles(wrap, links, length, held);
      assert.equal(turns[0], 0);
      assert.ok(turns.every((turn) => turn >= 0));
      assert.ok(Math.abs(turns.reduce((sum, turn) => sum + turn, 0) - 1080) < 1e-8);
    }
    const centre = wrapAngles(wrap, links, length, 8);
    for (let i = 1; i <= 8; ++i)
      assert.ok(Math.abs(centre[i]! - centre[17 - i]!) < 1e-8);
  }
});

test("one link needs no contour travel and invalid dimensions still fail", (): void => {
  const link = { start: 0, bends: 0 };
  const wrap = { along: 1, across: 2 };
  assert.deepEqual(wrapAngles(wrap, [link], 0, 0), [0]);
  assert.throws(() => wrapAngles({ ...wrap, across: 0 }, [link], 0, 0), /dimensions/u);
  assert.throws(() => wrapAngles({ ...wrap, thickness: -1 }, [link], 0, 0), /dimensions/u);
  assert.throws(() => wrapAngles(wrap, [link, link], 0, 0), /travel/u);
});
