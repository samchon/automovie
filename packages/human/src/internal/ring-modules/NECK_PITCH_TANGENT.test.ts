import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieFigureBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { resolveRingModules } from "./resolveRingModules";

test("the lower head ring reaches the jaw and meets the pivot plane behind a 25 degree nod", () => {
  const bones: IAutoMovieFigureBone[] = [
    { bone: "neck", parent: "chest", position: [0, 1.4, 0], radius: 0.05, tip: null },
    { bone: "head", parent: "neck", position: [0, 1.5, 0], radius: 0.09, tip: [0, 1.7, 0] },
    { bone: "jaw", parent: "head", position: [0, 1.49, 0], radius: 0.01, tip: [0, 1.45, 0.09] },
  ];
  const ring = resolveRingModules(bones, "head").find(({ bone }) => bone === "head")!.rings[0]!;
  const rear = ring.points.reduce((a, b) => a.z < b.z ? a : b);
  const chin = ring.points.reduce((a, b) => a.z > b.z ? a : b);
  const angle = 25 * Math.PI / 180;
  assert.ok(rear.z < 0);
  assert.ok(Math.abs((rear.y - 1.5) * AutoMovieGeometryMath.cos(angle) - rear.z * AutoMovieGeometryMath.sin(angle)) < 1e-12);
  assert.ok(Math.abs(chin.y - 1.45) < 1e-12 && Math.abs(chin.z - 0.09) < 1e-12);
});
