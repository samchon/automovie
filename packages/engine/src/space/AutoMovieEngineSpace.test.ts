import type {
  AutoMovieRingPlacement,
  IAutoMovieFootprintRing,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineSpace } from "../index";

describe("AutoMovieEngineSpace", (): void => {
  test("plan area uses the prepared rings' signed double areas", (): void => {
    function ring(doubleArea: number): IAutoMovieFootprintRing {
      return {
        points: [],
        plan: [],
        doubleArea,
      };
    }
    assert.deepEqual(
      AutoMovieEngineSpace.footprintArea({ outer: ring(-24), holes: [ring(2)] }),
      11,
      "a ring with a hole",
    );
    assert.deepEqual(
      AutoMovieEngineSpace.footprintArea({ outer: ring(24), holes: [] }),
      12,
      "no hole",
    );
  });

  test("classify a footprint with a prepared edge pass and a live planar fallback", (): void => {
    function point(x: number, z: number): IAutoMovieVector3 {
      return { x, y: 0, z };
    }
    const ring: IAutoMovieFootprintRing = AutoMovieEngineSpace.footprintRing([
      point(0, 0),
      point(2, 0),
      point(2, 2),
      point(0, 2),
    ]);
    const placement: (x: number, z: number) => AutoMovieRingPlacement =
      AutoMovieEngineSpace.prepareFootprintRingPlacement(ring);
    const queries: readonly [number, number, AutoMovieRingPlacement][] = [
      [-0, 1, "boundary"],
      [-0.5e-9, 1, "boundary"],
      [-2e-9, 1, "outside"],
      [1, -10, "outside"],
      [10, 1, "outside"],
      [1, 10, "outside"],
      [1, 1, "inside"],
    ];
    assert.deepEqual(
      queries.map(([x, z]) => placement(x, z)),
      queries.map(([, , expected]) => expected),
      "the rectangular rim, interior and exterior",
    );
    const contains: (x: number, z: number) => boolean =
      AutoMovieEngineSpace.prepareFootprintContains({
        outer: ring,
        holes: [
          AutoMovieEngineSpace.footprintRing([
            point(0.5, 0.5),
            point(1.5, 0.5),
            point(1.5, 1.5),
            point(0.5, 1.5),
          ]),
        ],
      });
    assert.deepEqual(
      [contains(1, 1), contains(0.5 + 0.5e-9, 1), contains(0.25, 1)],
      [false, true, true],
      "the hole's interior and rim",
    );

    const long: (x: number, z: number) => AutoMovieRingPlacement =
      AutoMovieEngineSpace.prepareFootprintRingPlacement(
        AutoMovieEngineSpace.footprintRing([
          point(2 ** 55, 0),
          point(1, 0),
          point(1, 4),
          point(2 ** 55, 4),
        ]),
      );
    assert.deepEqual(long(0, 0), "boundary", "the rounded end of the long edge");

    for (const vertex of ring.plan) vertex.x += 10;
    assert.deepEqual(placement(11, 1), "inside", "the current planar ring");

    const tiny: (x: number, z: number) => AutoMovieRingPlacement =
      AutoMovieEngineSpace.prepareFootprintRingPlacement(
        AutoMovieEngineSpace.footprintRing([
          point(0, 0),
          point(4 * Number.MIN_VALUE, 0),
          point(0, 1),
        ]),
      );
    assert.throws(() => tiny(1, 0), (): boolean => true, "an unrepresentable scaled edge");

    const large: (x: number, z: number) => AutoMovieRingPlacement =
      AutoMovieEngineSpace.prepareFootprintRingPlacement(
        AutoMovieEngineSpace.footprintRing([
          point(-Number.MAX_VALUE / 2, 0),
          point(-Number.MAX_VALUE / 4, 0),
          point(-Number.MAX_VALUE / 4, 1),
        ]),
      );
    assert.throws(
      () =>
      large(Number.MAX_VALUE, 0),
      (): boolean => true,
      "an overflowing probe difference",
    );
  });

  test("ground height follows the top support across overlap", (): void => {
    /**
     * Every axis projection and sample height in these axis-aligned fixtures is
     * dyadic.
     */
    const GROUND_ROUNDING: number = 0;

    function rectangle(
      left: number,
      right: number,
      front: number,
      back: number,
      y: number,
    ): IAutoMovieSurface["polygon"] {
      return [
        { x: left, y, z: front },
        { x: right, y, z: front },
        { x: right, y, z: back },
        { x: left, y, z: back },
      ];
    }
    const space: IAutoMovieSpace = {
      id: "ramp",
      walkable: ["deck", "slope"],
      surfaces: [
        {
          id: "deck",
          kind: "floor",
          polygon: rectangle(-3, 1, -1, 1, 1),
          anchor: { x: -1, y: 1, z: 0 },
          rampTo: null,
        },
        {
          id: "slope",
          kind: "ramp",
          polygon: rectangle(0, 4, -1, 1, 1),
          anchor: { x: 0, y: 1, z: 0 },
          rampTo: { x: 4, y: 3, z: 0 },
        },
        {
          id: "blocked",
          kind: "floor",
          polygon: rectangle(1.5, 2.5, 0.25, 0.75, 9),
          anchor: { x: 2, y: 9, z: 0.5 },
          rampTo: null,
        },
      ],
    };
    const ground: ReturnType<typeof AutoMovieEngineSpace.spaceGround> =
      AutoMovieEngineSpace.spaceGround(space, -7);
    const answers: [number, number, number][] = [
      [-1, 0, 1],
      [0, 0, 1],
      [0.5, 0, 1.25],
      [2, 0, 2],
      [4, 0, 3],
      [4.0625, 0, -7],
      [2, 0.5, -7],
      [5, 0, -7],
    ];
    assert.equal(
      answers.every(([x, z, expected]): boolean =>
        nclose(ground(x, z), expected, GROUND_ROUNDING),
      ),
      true,
      "known support, overlap, ramp and fallback heights",
    );
  });
});
