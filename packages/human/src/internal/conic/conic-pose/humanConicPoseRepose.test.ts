import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { humanConicPoseRepose } from "./humanConicPoseRepose";

test("curvature matching follows the same sections across a bent joint", (): void => {
  const source: IAutoMovieHumanConicLoft.IFamily = tube();
  const bent: IAutoMovieHumanConicPose.IReposeResult = humanConicPoseRepose(
    source,
    [[0, 0, 0], [100, 0, 0], [100, 100, 0]],
    source.up,
    carry,
  );
  const match: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined =
    bent.family.curvatureMatch;
  assert.ok(match && bent.station);
  assert.equal(match.anchor, 1);
  // The 40 mm straight transition now takes two half-turns. Both straight
  // runs keep 80 mm, and points inside the turn keep their arclength share.
  const half: number = bent.family.halves[0]!;
  assert.notEqual(half, 20);
  const expected: number[] = [70, 80 + half / 2, 80 + 1.5 * half, 90 + 2 * half];
  for (const [i, s] of match.stations.entries()) {
    assert.ok(Math.abs(s - expected[i]!) <= 1e-10);
    assert.equal(s, bent.family.knots[i + 1]);
  }
  assert.deepEqual(source.curvatureMatch?.stations, [70, 90, 110, 130]);
});

test("identity and material paths keep curvature in the original chart", (): void => {
  const source: IAutoMovieHumanConicLoft.IFamily = tube();
  for (const result of [
    humanConicPoseRepose(source, source.centres, source.up, carry),
    humanConicPoseRepose(
      source,
      [[0, 0, 0], [100, 0, 0], [100, 140, 0]],
      source.up,
      carry,
      "material",
    ),
  ]) {
    assert.equal(result.station, null);
    assert.equal(result.family.curvatureMatch, source.curvatureMatch);
    assert.equal(result.family.knots, source.knots);
  }
});

function carry(run: number, d: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return run === 0 ? d : [-d[1], d[0], d[2]];
}

function tube(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 70, 90, 110, 130, 200];
  const weight: number = Math.SQRT2 - 1;
  return {
    name: "tube",
    centres: [[0, 0, 0], [100, 0, 0], [200, 0, 0]],
    halves: [20],
    up: [0, 0, 1],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: [5, 0, 0, 5, -5, 0, 0, -5, weight, weight, weight, weight].map(
      (value: number): number[] => knots.map((): number => value),
    ),
    curvatureMatch: { anchor: 1, stations: [70, 90, 110, 130] },
  };
}
