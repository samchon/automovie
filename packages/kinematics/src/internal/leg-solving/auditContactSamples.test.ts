import assert from "node:assert/strict";
import { test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { drawWheel } from "../test/drawWheel";
import { playStated } from "../test/playStated";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { auditContactSamples } from "./auditContactSamples";

test.each([8, 16])("rig motion audit follows material speed over %i played intervals", (size) => {
  const seconds = Array.from({ length: size + 1 }, (_, i) => i / size);
  for (const [kind, base, turn, expected] of [
    ["cylinder", 0, -360 / Math.PI, 0],
    ["box", 0, 0, 1],
    ["box", 1, 0, 0],
  ] as const) {
    const played = playStated({
      end: 1,
      instants: { release: 0.25, middle: 0.5, return: 0.75 },
      bodies: [
        { id: "deck", rig: GROUND_RIG, place: [[0, base], 0, 0] },
        { id: "cart", rig: drawWheel({ kind, radius: 0.5 }), place: [[0, 1], 0.5, 0], values: { hub: [0, turn] } },
      ],
      statements: [
        { type: "relation", id: "early", meet: "surfaces", during: spanOf(atMoment("start"), atMoment("release")),
          a: onBody("deck", "top"), b: onBody("cart", "tread") },
        wishFrame({ id: "track", of: onBody("deck", "top"), when: { type: "moment", at: atMoment("middle") },
          hold: { x: base / 2 } }),
        { type: "relation", id: "late", meet: "surfaces", during: spanOf(atMoment("return")),
          a: onBody("deck", "top"), b: onBody("cart", "tread") },
      ],
    });
    const context = createContext(played, null);
    const audit = (statement: number) => auditContactSamples({ context, statement, seconds, breaks: [0.125, 0.5] });
    const rows = [...audit(played.numberOf("early")), ...audit(played.numberOf("late"))];
    assert.deepEqual(rows.map(({ start, end }) => [start, end]), [[0, 0.125], [0.125, 0.25], [0.75, 1]]);
    for (const row of rows) {
      assert.equal(row.reason, undefined);
      assert.ok(Math.abs(row.peakSpeed! - expected) < 1e-12, JSON.stringify(row));
      assert.ok(Math.abs(row.distance! - (row.end - row.start) * expected) < 1e-12);
    }
    assert.ok(audit(-1)[0]?.reason);
    assert.ok(auditContactSamples({ context, statement: played.numberOf("early"), seconds: [0, Infinity], breaks: [] })[0]?.reason);
    assert.ok(auditContactSamples({ context, statement: played.numberOf("early"), seconds: [0.5, 0.25], breaks: [] })[0]?.reason);
  }
});
