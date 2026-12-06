import { AutoMovieEngineCurve } from "@automovie/engine";
import type {
  IAutoMovieCubicBezierCurve64,
  IAutoMovieMeasureCurveLength64,
} from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("curve length integrates cubic arc length over the requested domain and diagnoses failed controls", (): void => {
  const length = AutoMovieEngineCurve.measureCurveLength64;
  const reads: number[] = [];
  function derivative(t: number): readonly [number, number, number] {
    reads.push(t);
    return [1, 0, 0];
  }
  const domain = { start: 0, end: 1 };
  const sample: IAutoMovieMeasureCurveLength64.IPiece = { domain, derivative };
  const measured = length([sample]);
  const tolerance: number = 1e-12;
  assert(
    Math.abs(measured.lengthMm - 1) <= tolerance &&
      measured.differenceMm <= tolerance &&
      reads.length === 26 &&
      reads[0] === 0 &&
      reads[1] === 1 &&
      reads
        .slice(2, 10)
        .every(
          (value, index, values) =>
            value > 0 &&
            value < 1 &&
            (index === 0 || value > values[index - 1]!),
        ) &&
      reads
        .slice(10)
        .every(
          (value, index, values) =>
            value > 0 &&
            value < 1 &&
            (index === 0 || value > values[index - 1]!),
        ),
    "one panel and preserved two-rule schedule",
  );
  assert(
    Math.abs(
      length([{ domain, derivative: () => [1, 0, 0] }], 1024).lengthMm - 1,
    ) <= tolerance,
    "1024 panels stay legal",
  );
  const degreeFifteen: { lengthMm: number; differenceMm: number } = length([
    {
      domain,
      derivative: (t: number): readonly [number, number, number] => [
        t ** 15,
        0,
        0,
      ],
    },
  ]);
  assert(
    Math.abs(degreeFifteen.lengthMm - 1 / 16) <= tolerance &&
      degreeFifteen.differenceMm <= tolerance,
    "eight-point quadrature integrates positive degree-fifteen speed",
  );
  assert.deepStrictEqual(
    length([{ domain, derivative: () => [0, 0, 0] }]),
    { lengthMm: 0, differenceMm: 0 },
    "finite zero speed",
  );
  const old: IAutoMovieCubicBezierCurve64 = {
    type: "cubicBezier",
    name: "unit-line",
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: [1],
    spans: [
      [
        [0, 0, 0],
        [1 / 3, 0, 0],
        [2 / 3, 0, 0],
        [1, 0, 0],
      ],
    ],
  };
  assert(
    Math.abs(
      AutoMovieEngineCurve.measureCubicCurveLength64(old, 1).lengthMm - 1,
    ) <= tolerance,
    "legacy cubic unit length",
  );

  const bad: [string, () => unknown, string][] = [
    ...[0, 1025].map((n): [string, () => unknown, string] => [
      String(n),
      () => length([sample], n),
      "integer in [1,1024]",
    ]),
    [
      "reversed domain",
      () => length([{ ...sample, domain: { start: 1, end: 0 } }]),
      "increasing representable domains",
    ],
    [
      "domain width overflow",
      () =>
        length([
          {
            ...sample,
            domain: { start: -Number.MAX_VALUE, end: Number.MAX_VALUE },
          },
        ]),
      "increasing representable domains",
    ],
    [
      "speed overflow",
      () =>
        length([
          {
            domain,
            derivative: () => [Number.MAX_VALUE, Number.MAX_VALUE, 0],
          },
        ]),
      "original world derivatives or speed overflow",
    ],
    [
      "collapsed chart",
      () =>
        length([
          {
            domain: { start: 1, end: 1 + Number.EPSILON },
            derivative: () => [1, 0, 0],
          },
        ]),
      "nodes are not representable",
    ],
  ];
  assert.deepStrictEqual(
    bad
      .filter(([, attempt, message]) => !throwsError(attempt, message))
      .map(([name]) => name),
    [],
    "strict chart and derivative refusals",
  );
  const original = new Error("source stopped");
  let received: unknown;
  try {
    length([
      {
        domain,
        derivative: () => {
          throw original;
        },
      },
    ]);
  } catch (error) {
    received = error;
  }
  assert(received === original, "callback exception preserves identity");
});
