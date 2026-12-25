import assert from "node:assert/strict";
import { test } from "vitest";

import { deriveHumanMouthRelief } from "./deriveHumanMouthRelief";

test("a jaw without teeth keeps the relief of its lip, and the upper one its palate", (): void => {
  const mouth: Parameters<typeof deriveHumanMouthRelief>[0]["mouth"] = {
    teeth: [], stomion: 12, front: 76, width: 25, upper: 9, lower: 10, ridge: [57, 24],
    cavity: [55, 10].map((x) => ({ x, y: 12, width: 24, up: 14, down: 14, sweep: 0 })),
  };
  const point = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z });
  for (const [jaw, plane, lip] of [["lower", 0, 12], ["upper", 26, 14]] as const) {
    const { corner, columns, heights } = deriveHumanMouthRelief({
      mouth, jaw, plane, resting: [], place: point, turn: point,
    });
    assert.ok([corner.x, corner.y, corner.z].every(Number.isFinite), `${jaw}: ${corner.x}`);
    assert.ok(columns > 0 && heights.length > 0 && heights.length % columns === 0);
    assert.ok(Math.abs(Math.max(...heights) - lip / 1000) < 1e-9, `${jaw}: ${Math.max(...heights)}`);
  }
});
