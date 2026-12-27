import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundPair } from "./boundPair";

test("one hinge keeps both radial and axial offsets at the ends of its arc", () => {
  const hinge = {
    type: "hinge", axis: { x: 0, y: 0, z: 1 }, centre: { x: 0, y: 0, z: 0 },
    least: 0, most: Math.PI,
  } as const;
  const a = { x: 5, y: 0, z: 2 };
  const b = { x: 2, y: 0, z: -2 };
  assert.deepEqual(boundPair(a, b, [hinge]), { least: 5, most: Math.sqrt(65) });
  const arc = { ...hinge, least: Math.PI / 6, most: Math.PI / 3 };
  // The reach proof widens each endpoint by one picoradian.
  const gap = (angle: number): number => {
    const sine = AutoMovieGeometryMath.sin(angle / 2);
    return Math.sqrt(25 + 40 * (sine * sine));
  };
  assert.deepEqual(boundPair(a, b, [arc]), {
    least: gap(arc.least - 1e-12), most: gap(arc.most + 1e-12),
  });
});
