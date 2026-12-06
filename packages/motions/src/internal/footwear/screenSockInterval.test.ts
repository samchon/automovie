import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import { screenSockInterval } from "./screenSockInterval";

const triangle: readonly IAutoMovieVector3[] = [
  point(0, 0, 0),
  point(0.08, 0, 0),
  point(0, 0.08, 0),
];

describe("screenSockInterval", () => {
  test("skips a face that every observed box clears by the refinement", () => {
    const observed: ISockObservedSolid[][] = [[above(0.0011)], [above(0.02)]];

    assert.deepStrictEqual(
      screenSockInterval([[0, 1, 2]], triangle, triangle, observed, [0, 1]),
      [],
    );
  });

  test("pads the face by half the refinement for each observation", () => {
    // The face's padded top is z = 0.0005 m. Observation 0 brings the probe
    // within the refinement of the bare face; observation 2 is 0.0009 m above
    // the padded top and observation 1 is 0.0011 m above it.
    const observed: ISockObservedSolid[][] = [
      [above(0.0009)],
      [above(0.0016)],
      [above(0.0014)],
    ];
    const [face] = screenSockInterval(
      [[0, 1, 2]],
      triangle,
      triangle,
      observed,
      [0, 1, 2],
    );

    assert.deepStrictEqual(face!.pairs, [
      { probe: 0, observation: 0 },
      { probe: 0, observation: 2 },
    ]);
  });

  test("orders pairs by probe, then by the interval's reading order", () => {
    const observed: ISockObservedSolid[][] = [
      [above(0.0005), above(0.0005)],
      [above(0.02), above(0.0005)],
      [above(0.0005), above(0.02)],
    ];
    const [face] = screenSockInterval(
      [[0, 1, 2]],
      triangle,
      triangle,
      observed,
      [2, 0, 1],
    );

    assert.deepStrictEqual(face!.pairs, [
      { probe: 0, observation: 2 },
      { probe: 0, observation: 0 },
      { probe: 1, observation: 0 },
      { probe: 1, observation: 1 },
    ]);
  });

  test("bounds the face over both cloth samples", () => {
    // The face rises 0.01 m between the samples. A box 0.0105 m up is a
    // refinement clear of the earlier sample but not of the later one.
    const raised: IAutoMovieVector3[] = triangle.map(
      ({ x, y }): IAutoMovieVector3 => point(x, y, 0.01),
    );
    const observed: ISockObservedSolid[][] = [[above(0.0105)]];

    assert.deepStrictEqual(
      screenSockInterval([[0, 1, 2]], triangle, triangle, observed, [0]),
      [],
    );
    for (const [before, after] of [[triangle, raised], [raised, triangle]] as const)
      assert.deepStrictEqual(
        screenSockInterval([[0, 1, 2]], before, after, observed, [0])[0]!.pairs,
        [{ probe: 0, observation: 0 }],
      );
  });
});

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

/** A small box over the face's interior whose lowest point is at `z`. */
function above(z: number): ISockObservedSolid {
  const bounds: IAutoMoviePropBox = {
    min: point(0.01, 0.01, z),
    max: point(0.02, 0.02, z + 0.01),
  };
  return {
    pose: {
      position: point(0.015, 0.015, z + 0.005),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    bounds,
  };
}
