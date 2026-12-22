import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { leanShin } from "./leanShin";

const hip: IAutoMovieVector3 = { x: 0.1, y: 0.6, z: -0.3 };
const [thigh, shin, along, ahead]: readonly [number, number, number, number] = [0.42, 0.4, 0.15, 0.05];
const rounding = 1e-12;

/** The knee that a hip, an ankle and the side it bends to leave. */
function kneeOf(ankle: IAutoMovieVector3, bend: IAutoMovieVector3): IAutoMovieVector3 {
  const way = V.subtract(ankle, hip);
  const length = V.length(way), d = V.normalize(way);
  const share = (thigh * thigh + length * length - shin * shin) / (2 * length);
  const off = V.normalize(V.addScaled(bend, d, -V.dot(bend, d)));
  return V.addScaled(V.addScaled(hip, d, share), off, Math.sqrt(thigh * thigh - share * share));
}

test("the front of the shin lies on its place and faces the wanted way", () => {
  const place: IAutoMovieVector3 = { x: -0.1, y: 0.55, z: 0.1 };
  const facing: IAutoMovieVector3 = V.normalize({ x: 0.2, y: 1, z: 0.4 });
  const { ankle, bend } = leanShin({ hip, place, thigh, shin, along, ahead, facing, knee: hip });
  const knee = kneeOf(ankle, bend);
  assert.ok(nclose(V.distance(hip, knee), thigh, rounding) && nclose(V.distance(knee, ankle), shin, rounding));
  const down = V.normalize(V.subtract(ankle, knee));
  // The knee is a hinge, so the front of the shin lies in the plane of the leg.
  const thighWay = V.subtract(knee, hip);
  const front = V.normalize(V.addScaled(thighWay, down, -V.dot(thighWay, down)));
  assert.ok(vclose(V.addScaled(V.addScaled(knee, down, along), front, ahead), place, rounding));
  // No turn about the line from the hip to the place faces it better: across that line both point the same way.
  const line = V.normalize(V.subtract(place, hip));
  const across = (way: IAutoMovieVector3): IAutoMovieVector3 => V.normalize(V.addScaled(way, line, -V.dot(way, line)));
  assert.ok(vclose(across(front), across(facing), rounding));
});

test("a direction along the leg leaves the knee on the side where it was", () => {
  const place: IAutoMovieVector3 = V.add(hip, { x: 0, y: 0, z: 0.45 });
  const { bend } = leanShin({ hip, place, thigh, shin, along, ahead, facing: { x: 0, y: 0, z: 1 }, knee: V.add(hip, { x: 0, y: 0.1, z: 0.2 }) });
  assert.ok(vclose(bend, { x: 0, y: 1, z: 0 }, rounding));
});
