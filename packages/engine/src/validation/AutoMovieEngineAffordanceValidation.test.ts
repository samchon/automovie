import type {
  AutoMovieAffordanceKind,
  IAutoMovieAffordance,
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineAffordanceValidation } from "../index";

describe("AutoMovieEngineAffordanceValidation", (): void => {
  test("affordanceFollowedTravel is how far a coupled articulation travels for its leader's travel", (): void => {
    const ratio: IAutoMovieAffordanceCoupling = {
      type: "ratio",
      id: "gear",
      ratio: 0.5,
    };
    const table: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "cam",
      table: [
        { leader: 0, follower: 0 },
        { leader: 1, follower: 10 },
        { leader: 3, follower: 20 },
      ],
    };
    assert.deepEqual(
      [
        AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(ratio, 4),
        ...[-1, 1, 2, 5].map((leader: number): number =>
          AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(table, leader),
        ),
      ],
      [2, 0, 10, 15, 20],
      "the followed travel",
    );

    const small: number = 2 ** -600;
    const high: number = 2 ** 1023;
    assert.equal(
      nclose(
        AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(
          {
            type: "table",
            id: "small",
            table: [
              { leader: 0, follower: 0 },
              { leader: small, follower: small },
            ],
          },
          small / 2,
        ),
        small / 2,
        0,
      ),
      true,
      "the half-travel identity survives a product below the least subnormal",
    );
    assert.equal(
      nclose(
        AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(
          {
            type: "table",
            id: "steep",
            table: [
              { leader: 0, follower: 0 },
              { leader: 2 ** 10, follower: -(2 ** 30) },
            ],
          },
          Number.MIN_VALUE,
        ),
        -(2 ** -1054),
        0,
      ),
      true,
      "a slope of 2^20 amplifies one least subnormal before it rounds away",
    );
    assert.equal(
      [0, high / 2].every((leading: number): boolean =>
        nclose(
          AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(
            {
              type: "table",
              id: "wide",
              table: [
                { leader: -high, follower: high },
                { leader: high, follower: -high },
              ],
            },
            leading,
          ),
          -leading,
          0,
        ),
      ),
      true,
      "opposing extremes interpolate at the midpoint and third quarter",
    );
  });

  test("inverts coupled travel where the leader is uniquely determined", (): void => {
    const gear: IAutoMovieAffordanceCoupling = {
      type: "ratio",
      id: "gear",
      ratio: -2,
    };
    const domain: IAutoMovieAffordanceTravelRange.IResult = {
      minimum: 1,
      maximum: 4,
    };
    assert.deepEqual(
      [-1, -2, -5, -8, -9].map((follower: number): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          gear,
          follower,
          domain,
        ),
      ),
      [null, 1, 2.5, 4, null],
      "the inverse of -2 times the leader holds only on the legal image",
    );
    assert.deepEqual(
      AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
        { ...gear, ratio: 0 },
        0,
      ),
      null,
      "a constant ratio has no unique inverse",
    );

    const rising: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "rising-cam",
      table: [
        { leader: 0, follower: 0 },
        { leader: 2, follower: 2 },
        { leader: 6, follower: 8 },
      ],
    };
    const falling: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "falling-cam",
      table: [
        { leader: 0, follower: 8 },
        { leader: 2, follower: 6 },
        { leader: 6, follower: 0 },
      ],
    };
    assert.deepEqual(
      [-1, 0, 1, 2, 5, 8, 9].map((follower: number): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          rising,
          follower,
        ),
      ),
      [null, 0, 1, 2, 4, 6, null],
      "the rising cam inverts both unequal slopes and admits the table endpoints",
    );
    assert.deepEqual(
      [8, 7, 6, 4.5, 3, 2].map((follower: number): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          falling,
          follower,
          domain,
        ),
      ),
      [null, 1, 2, 3, 4, null],
      "the falling cam intersects its image with the allowed leader range",
    );

    const maximum: number = Number.MAX_VALUE;
    const wideOutput: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "wide-output",
      table: [
        { leader: 0, follower: -maximum },
        { leader: 1, follower: maximum },
      ],
    };
    assert.deepEqual(
      [-maximum, -maximum / 2, 0, maximum / 2, maximum].map(
        (follower: number): number | null =>
          AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
            wideOutput,
            follower,
          ),
      ),
      [0, 0.25, 0.5, 0.75, 1],
      "a finite output span returns its exact endpoints and interior quarters",
    );
    const wideInput: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "wide-input",
      table: [
        { leader: -maximum, follower: 1 },
        { leader: maximum, follower: -1 },
      ],
    };
    assert.deepEqual(
      [1, 0, -1].map((follower: number): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          wideInput,
          follower,
        ),
      ),
      [-maximum, 0, maximum],
      "a decreasing map returns the exact endpoints of a wide input span",
    );
    const power: number = 2 ** 800;
    assert.deepEqual(
      AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
        {
          type: "table",
          id: "wide-product",
          table: [
            { leader: 0, follower: 0 },
            { leader: power, follower: power },
          ],
        },
        power / 2,
      ),
      power / 2,
      "a finite midpoint survives an overflowing interpolation product",
    );

    const small: number = 2 ** -600;
    const subnormalProductSpan: number = 2 ** -530;
    const subnormalProductQuery: number = 3 * 2 ** -545;
    const smallLeader: number | null =
      AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
        {
          type: "table",
          id: "small-product",
          table: [
            { leader: 0, follower: 0 },
            { leader: small, follower: small },
          ],
        },
        small / 2,
      );
    const roundedLeader: number | null =
      AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
        {
          type: "table",
          id: "subnormal-product",
          table: [
            { leader: 0, follower: 0 },
            { leader: subnormalProductSpan, follower: subnormalProductSpan },
          ],
        },
        subnormalProductQuery,
      );
    const steepLeader: number | null =
      AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
        {
          type: "table",
          id: "small-fraction",
          table: [
            { leader: 0, follower: 0 },
            { leader: 2 ** 30, follower: -(2 ** 10) },
          ],
        },
        -Number.MIN_VALUE,
      );
    assert.equal(
      smallLeader !== null &&
        roundedLeader !== null &&
        steepLeader !== null &&
        nclose(smallLeader, small / 2, 0) &&
        nclose(roundedLeader, subnormalProductQuery, 0) &&
        nclose(steepLeader, 2 ** -1054, 0),
      true,
      "the inverse keeps its exact dyadic value across three underflow cases",
    );

    const halfWidth: number = 2 ** 1023;
    const wideBounds: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "wide-bounds",
      table: [
        { leader: 0, follower: -halfWidth },
        { leader: 1, follower: halfWidth },
      ],
    };
    assert.deepEqual(
      [-halfWidth, -halfWidth / 2, 0, halfWidth / 2, halfWidth].map(
        (follower: number): number | null =>
          AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
            wideBounds,
            follower,
            {
              minimum: 0.25,
              maximum: 0.75,
            },
          ),
      ),
      [null, 0.25, 0.5, 0.75, null],
      "finite forward images bound a wide output segment's legal interior domain",
    );
    const wideLeaderBounds: IAutoMovieAffordanceCoupling = {
      type: "table",
      id: "wide-leader-bounds",
      table: [
        { leader: -halfWidth, follower: 0 },
        { leader: halfWidth, follower: 1 },
      ],
    };
    assert.deepEqual(
      [0, 0.25, 0.5, 0.75, 1].map((follower: number): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          wideLeaderBounds,
          follower,
          {
            minimum: -halfWidth / 2,
            maximum: halfWidth / 2,
          },
        ),
      ),
      [null, -halfWidth / 2, 0, halfWidth / 2, null],
      "wide leader coordinates recover the exact interior domain ends",
    );

    const invalid: NonNullable<IAutoMovieAffordanceCoupling["table"]>[] = [
      [],
      [{ leader: 0, follower: 0 }],
      [
        { leader: 0, follower: 0 },
        { leader: 0, follower: 2 },
        { leader: 6, follower: 8 },
      ],
      [
        { leader: 0, follower: 0 },
        { leader: 2, follower: 0 },
        { leader: 6, follower: 8 },
      ],
      [
        { leader: 0, follower: 0 },
        { leader: 2, follower: 9 },
        { leader: 6, follower: 8 },
      ],
      [
        { leader: 0, follower: 2 },
        { leader: 2, follower: 2 },
      ],
    ];
    assert.deepEqual(
      invalid.map((table: (typeof invalid)[number]): number | null =>
        AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          { type: "table", id: "cam", table },
          2,
        ),
      ),
      [null, null, null, null, null, null],
      "non-invertible tables refuse even a request inside their overall range",
    );
  });

  test("affordanceTravelRange is the range an articulation may travel", (): void => {
    function affordance(
      kind: AutoMovieAffordanceKind,
      extra: Partial<IAutoMovieAffordance> = {},
    ): IAutoMovieAffordance {
      return {
        id: kind,
        kind,
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        ...extra,
      };
    }
    assert.deepEqual(
      [
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("crank"),
        ),
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("wheel", { travel: 3 }),
        ),
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("hinge", { travel: 90, reverse: 30 }),
        ),
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("slider", { travel: 0.25 }),
        ),
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("button", { travel: 0.01, reverse: 1 }),
        ),
        AutoMovieEngineAffordanceValidation.affordanceTravelRange(
          affordance("pedal"),
        ),
      ],
      [
        { minimum: null, maximum: null },
        { minimum: -3, maximum: 3 },
        { minimum: -30, maximum: 90 },
        { minimum: 0, maximum: 0.25 },
        { minimum: 0, maximum: 0.01 },
        { minimum: 0, maximum: 0 },
      ],
      "each kind's travel range",
    );
  });
});
