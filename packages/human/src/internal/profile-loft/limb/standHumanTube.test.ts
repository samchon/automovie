import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { standHumanTube } from "./standHumanTube";

const LENGTH: number = 100;

/** A straight tube ahead of 100 mm whose middle and radius run from one end to the other. */
function layTube([low, high]: readonly [number, number], radius: (share: number) => number, from: number = 0): IHumanLimbTube {
  const frame = (place: number): IHumanRigFrame =>
    ({ origin: [0, low + (high - low) * place, LENGTH * place], along: [0, 0, 1], side: [1, 0, 0], front: [0, 1, 0] });
  return {
    reach: { from, root: 0, to: 1, depth: 0 }, girdle: radius(0), frame,
    at: (place, direction) => {
      const [turn, [x, y, z]]: [number, AutoMovieVector3Tuple] = [direction * Math.PI / 180, frame(place).origin];
      return [x + radius(place) * AutoMovieGeometryMath.cos(turn), y + radius(place) * AutoMovieGeometryMath.sin(turn), z];
    },
    placeOf: ([, , z]) => z / LENGTH,
    bearing: ([x, y], place) => ({ direction: AutoMovieGeometryMath.atan2(y - frame(place).origin[1], x) * 180 / Math.PI, out: [0, 1, 0] }),
    over: ([x, y], place) => AutoMovieGeometryMath.hypot(x, y - frame(place).origin[1]) - radius(place),
  };
}

const lowest = (tube: IHumanLimbTube, place: number): number => tube.at(place, 270)[1];

test("a skin on both ends of its way stands on both, whichever lay deeper", (): void => {
  for (const middles of [[5, 20], [20, 5], [40, 40]] as const) {
    const tube: IHumanLimbTube = layTube(middles, (share) => 20 - 8 * AutoMovieGeometryMath.sin(Math.PI * share));
    const stood: IHumanLimbTube = standHumanTube(tube, [tube.frame(0).origin, tube.frame(1).origin], "both");
    assert.ok(Math.abs(lowest(stood, 0)) < 1e-9 && Math.abs(lowest(stood, 1)) < 1e-9 && lowest(stood, 0.5) > 7);
    const [before, after]: AutoMovieVector3Tuple[] = [tube, stood].map((one) => one.at(0.3, 200)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
    assert.deepEqual([after![0], after![2]], [before![0], before![2]]);
    assert.ok(Math.abs(stood.placeOf(after!)! - 0.3) < 1e-9 && Math.abs(stood.over(after!, 0.3)) < 1e-9);
    assert.ok(Math.abs(stood.bearing(after!, 0.3).direction + 160) < 1e-9);
  }
});

test("a skin that rests on its end turns about the start of its way", (): void => {
  // The start stands 5 mm over the ground, the end 9 over it or 6 under it. The root goes on behind the start.
  for (const end of [19, 4]) {
    const tube: IHumanLimbTube = layTube([25, end], (share) => 20 - 10 * share, -0.2);
    const stood: IHumanLimbTube = standHumanTube(tube, [tube.frame(0).origin, tube.frame(1).origin], "end");
    assert.ok(Math.abs(lowest(stood, 0) - 5) < 1e-9);
    assert.ok(Math.abs(lowest(stood, 1)) < 1e-9);
  }
});
