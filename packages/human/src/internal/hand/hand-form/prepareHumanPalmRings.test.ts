import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandClear,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { HumanPalmRingReader } from "./HumanPalmRingReader";
import { prepareHumanPalmRings } from "./prepareHumanPalmRings";

test("the accepted contour is sampled once and detached for every consumer", () => {
  const read: HumanPalmRingReader = prepareHumanPalmRings();
  // A cylinder 16 mm long with a 2 mm radius and the branch at station 0.
  const series: number[][] = [[0, 0, 2, 2, 1], [0, 0, 2, 2, 1]];
  const prior: Parameters<HumanPalmRingReader>[0] = {
    branch: 0,
    palm: { stations: [0, 16], series },
    ends: [[-2, 16], [2, 16]],
    webs: [],
    palmSection: { order: 8, samples: 16 },
  };
  const target: IAutoMovieHumanHandClear = { point: [0, 2, 0], margin: 1 };
  let points: number = 0;
  const palm: Parameters<HumanPalmRingReader>[1] = {
    span: 16,
    point(u: number, t: number): AutoMovieVector3Tuple {
      points++;
      return [16 * u, series[0]![2]! * Math.cos(t), 2 * Math.sin(t)];
    },
  };
  const first: AutoMovieVector3Tuple[][] = read(prior, palm, [target]);
  // Four rejected quarter-mm rings, followed by each published ring once.
  assert.equal(points, 8 * (4 + first.length));
  first[0]![0]![1] = 100;
  first.pop();
  points = 0;
  const next: AutoMovieVector3Tuple[][] = read(structuredClone(prior), palm, [target]);
  assert.equal(points, 0);
  close(next[0]![0]![1], 2);
  close(next[next.length - 1]![0]![0], 1);
  target.margin = 1.01;
  const shifted: AutoMovieVector3Tuple[][] = read(prior, palm, [target]);
  close(shifted[shifted.length - 1]![0]![0], 1.25);
  series[0]![2] = 3;
  close(read(prior, palm, [target])[0]![0]![1], 3);
  close(next[0]![0]![1], 2);
});

test("a web edit changes the terminal contour even at fixed span and order", () => {
  const read: HumanPalmRingReader = prepareHumanPalmRings();
  const web: IAutoMovieHumanArmPrior.IWeb = {
    a: 16, b: 0, c: 0, depth: 0, width: 1, reach: 2,
  };
  const prior: Parameters<HumanPalmRingReader>[0] = {
    branch: 0,
    palm: { stations: [0, 16], series: [[0, 0, 2, 2, 1], [0, 0, 2, 2, 1]] },
    ends: [[-2, 16], [2, 16]],
    webs: [web],
    palmSection: { order: 4, samples: 16 },
  };
  const palm: Parameters<HumanPalmRingReader>[1] = {
    span: 16,
    point: (u: number, t: number): AutoMovieVector3Tuple => [
      16 * u,
      2 * Math.cos(t),
      2 * Math.sin(t) * (1 - u * web.depth),
    ],
  };
  const before: AutoMovieVector3Tuple[][] = read(prior, palm, []);
  web.depth = 0.5;
  close(read(prior, palm, [])[0]![1]![2], -1);
  close(before[0]![1]![2], -2);
  prior.palmSection.order = 8;
  close(read(prior, palm, [])[0]![1]![2], -Math.SQRT1_2);
});

function close(actual: number, expected: number): void {
  // Millimetres. Allow double-precision polar evaluation over a 16 mm cylinder.
  assert.ok(Math.abs(actual - expected) <= 1e-13, `${actual} vs ${expected}`);
}
