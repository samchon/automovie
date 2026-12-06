import {
  AutoMovieEngineConicArc,
  AutoMovieEngineLoftPhaseSource,
  AutoMovieEngineLoftSectionSource,
  AutoMovieEngineViewConic,
} from "@automovie/engine";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftPhaseSource,
  IAutoMovieLoftSectionSourceFamily,
  IAutoMovieResult,
  IAutoMovieViewConic,
  IAutoMovieViewSectionField,
} from "@automovie/interface";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Bind only complete endpoint families and prepare representable native phase
 * interpolation. A valid basis and four-quarter native endpoint retain their
 * numeric data; out-of-domain endpoint or station data is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two endpoint variants, the required rows, finite station conversion and explicit conic fixture.
 * @evidence contracts/development/testing.md#behavioral-verification Calls actual bind, endpoint and phase prepare/read with malformed families, copied invalid bindings, unrepresentable spacing and derivative maps, and verifies the admitted station's exact weights and point.
 * @evidence contracts/development/testing.md#independent-expectations Concentric circular sections of radii 8 and 12 have midpoint radius 10. Two natural knots give linear cardinal weights with slopes -1 and 1 and zero curvature; the supplied first and second coordinate derivatives scale those rows explicitly.
 */
export function test_engine_geometry_loft_section_source_admission(): void {
  const layer: IAutoMovieLoftChain.ILayer = {
    y: 1,
    coefficients: [1, 2],
    slopes: [3, 4],
    curvatures: [5, 6],
  };
  const basis: IAutoMovieLoftSectionSourceFamily = {
    kind: "basis",
    order: 1,
    rows: [
      [1, 2],
      [3, 4],
      [5, 6],
    ],
  };
  const extents: IAutoMovieViewSectionField.IStationJet[] = [
    [8, 1, -1],
    [9, 2, -2],
    [10, 3, -3],
    [11, 4, -4],
  ];
  const shoulders: IAutoMovieViewSectionField.IStationJet[] = [
    [0.5, 0.1, -0.1],
    [0.4, 0.1, -0.1],
    [0.3, 0.1, -0.1],
    [0.2, 0.1, -0.1],
  ];
  const native: IAutoMovieLoftSectionSourceFamily = {
    kind: "native",
    inputs: { extents, shoulders },
  };
  for (const family of [basis, native]) {
    const sectionSource = AutoMovieEngineLoftSectionSource.bind(layer, family);
    TestValidator.equals(
      "bound finite endpoint family",
      AutoMovieEngineLoftSectionSource.endpoint({ ...layer, sectionSource }, 2)!
        .field,
      family,
    );
    TestValidator.predicate(
      "field and snapshot are independent copies",
      sectionSource.field !== family &&
        sectionSource.snapshot !== sectionSource.field,
    );
  }

  for (const family of [
    { ...basis, order: 0, rows: [[], [], []] },
    {
      ...basis,
      rows: [
        [1, 2, 3],
        [3, 4],
        [5, 6],
      ],
    },
    { ...native, inputs: { extents: [[8], ...extents.slice(1)], shoulders } },
    {
      ...native,
      inputs: {
        extents,
        shoulders: [[1, 0, 0], ...shoulders.slice(1)],
      },
    },
  ] as unknown as IAutoMovieLoftSectionSourceFamily[])
    TestValidator.predicate(
      "invalid endpoint data of family " + family.kind + " is rejected",
      throwsError(
        () => AutoMovieEngineLoftSectionSource.bind(layer, family),
        "actual complete generating family",
      ),
    );

  const curves: IAutoMovieViewConic.ICurve[] = [8, 12].map((radius) => {
    const shoulder: number = Math.SQRT2 - 1;
    const curvature: number = AutoMovieEngineConicArc.curvature(
      radius,
      radius,
      shoulder,
    );
    return AutoMovieEngineViewConic.create(
      new Array<number>(4).fill(radius),
      new Array<number>(4).fill(shoulder),
      new Array<number>(4).fill(curvature),
    );
  });
  const prepared: IAutoMovieResult<IAutoMovieLoftPhaseSource.ISource> =
    AutoMovieEngineLoftPhaseSource.prepare([0, 1], curves);
  if (!prepared.success) throw new Error(prepared.reason);
  const station: IAutoMovieLoftPhaseSource.IStation =
    AutoMovieEngineLoftPhaseSource.station(prepared.value, 0.5, [0.5, 2]);
  TestValidator.equals(
    "linear cardinal weights after a station reparameterization",
    station.weights,
    [
      [0.5, 0.5],
      [-0.5, 0.5],
      [-2, 2],
    ],
  );
  TestValidator.equals(
    "the midpoint of radius 8 and 12 at phase zero",
    AutoMovieEngineLoftPhaseSource.point(station, 0),
    [10, 0],
  );

  for (const coordinates of [
    [1, 0],
    [-Number.MAX_VALUE, Number.MAX_VALUE],
    [0, Number.MIN_VALUE],
  ])
    TestValidator.predicate(
      "source refuses impossible physical cardinal data for " + coordinates,
      !AutoMovieEngineLoftPhaseSource.prepare(coordinates, curves).success,
    );

  const brokenCurve: IAutoMovieViewConic.ICurve = {
    ...curves[0]!,
    quarters: curves[0]!.quarters.map((quarter, index) =>
      index === 0 ? { ...quarter, extents: [0, 8] } : quarter,
    ),
  };
  TestValidator.equals(
    "source refuses a zero half extent",
    AutoMovieEngineLoftPhaseSource.prepare([0, 1], [brokenCurve, curves[1]!]),
    {
      success: false,
      reason: "native phase source has malformed quarter data",
    },
  );

  for (const [q, change, reason] of [
    [2, undefined, "no in-domain coordinate"],
    [-1, [1, 0], "no in-domain coordinate"],
  ] as const)
    TestValidator.predicate(
      "station refuses " + q + " with change " + change,
      throwsError(
        () => AutoMovieEngineLoftPhaseSource.station(prepared.value, q, change),
        reason,
      ),
    );

  const steep: IAutoMovieResult<IAutoMovieLoftPhaseSource.ISource> =
    AutoMovieEngineLoftPhaseSource.prepare([0, 0.5], curves);
  if (!steep.success) throw new Error(steep.reason);
  TestValidator.predicate(
    "finite change coefficients can still overflow the interpolation weights",
    throwsError(
      () =>
        AutoMovieEngineLoftPhaseSource.station(steep.value, 0.25, [
          Number.MAX_VALUE,
          0,
        ]),
      "finite interpolation weights",
    ),
  );
}
