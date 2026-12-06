import { AutoMovieEngineCurve } from "@automovie/engine";
import type {
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieCurvePrimitive64,
  IAutoMovieEvaluateBernstein64,
} from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("curve tessellation admission owns parameter seams and refuses nonrepresentable tessellation arithmetic", (): void => {
  const engine = AutoMovieEngineCurve;
  const piece: IAutoMovieBernsteinCurvePiece64 = {
    primitive: "polynomialBezier",
    degree: 1,
    controls: [
      [0, 0, 0],
      [1, 0, 0],
    ],
  };
  assert.deepStrictEqual(
    [0, 0.5, 1].map((t) => engine.evaluateBernstein64(piece, t)),
    [0, 0.5, 1].map(
      (x): IAutoMovieEvaluateBernstein64.IResult => ({
        point: [x, 0, 0],
        derivative: [1, 0, 0],
      }),
    ),
    "local endpoints, midpoint and derivative",
  );
  const large: number = 1e308;
  assert.deepStrictEqual(
    engine.evaluateBernstein64(
      {
        ...piece,
        degree: 2,
        controls: [
          [large, 0, 0],
          [-large, 0, 0],
          [large, 0, 0],
        ],
      },
      0.5,
    ),
    { point: [0, 0, 0], derivative: [0, 0, 0] },
    "polynomial cancellation is representable",
  );
  function rational(scale: number): IAutoMovieBernsteinCurvePiece64 {
    return {
      primitive: "rationalBezier",
      degree: 1,
      homogeneousNumerator: [
        [0, 0, 0],
        [2 * scale, 0, 0],
      ],
      weights: [scale, 2 * scale],
      controls: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    };
  }
  function matchesRational(
    result: IAutoMovieEvaluateBernstein64.IResult,
  ): boolean {
    return (
      Math.abs(result.point[0] - 2 / 3) <= 1e-15 &&
      Math.abs(result.derivative[0] - 8 / 9) <= 1e-15
    );
  }
  assert(
    [1, 1e200].every((scale) =>
      matchesRational(engine.evaluateBernstein64(rational(scale), 0.5)),
    ),
    "common rational scale leaves the value and derivative",
  );
  const independentY = engine.evaluateBernstein64(
    {
      primitive: "rationalXZPolynomialYBezier",
      degree: 1,
      homogeneousNumerator: [
        [0, 0, 0],
        [2, 0, 0],
      ],
      weights: [1, 2],
      polynomialYControls: [0, 4, 0],
    },
    0.5,
  );
  assert(
    matchesRational(independentY) &&
      independentY.point[1] === 2 &&
      independentY.derivative[1] === 0,
    "hybrid uses its independently ordered Y polynomial",
  );

  const line = {
    type: "bernstein",
    name: "line",
    closed: false,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals: [1],
    pieces: [piece],
  } satisfies IAutoMovieCurvePrimitive64;
  const seam = {
    ...line,
    phaseIntervals: [0.25, 0.75],
    pieces: [
      piece,
      {
        ...piece,
        controls: [
          [1, 0, 0],
          [1, 2, 0],
        ],
      },
    ],
  } satisfies IAutoMovieCurvePrimitive64;
  assert.deepStrictEqual(
    [engine.evaluateCurve64(seam, 0.25), engine.evaluateCurve64(seam, 1)],
    [
      { point: [1, 0, 0], tangentPerParameter: [0, 2 / 0.75, 0] },
      { point: [1, 2, 0], tangentPerParameter: [0, 2 / 0.75, 0] },
    ],
    "seam selects the following piece and final selects local one",
  );
  const oval = {
    type: "analyticOval",
    name: "oval",
    closed: true,
    unit: "mm",
    phaseUnit: "turn",
    center: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 1, 0],
    radiusU: 1,
    radiusV: 1,
  } satisfies IAutoMovieCurvePrimitive64;
  const at = engine.evaluateCurve64(oval, 0.25);
  assert(
    Math.abs(at.point[0]) <= 1e-15 &&
      at.point[1] === 1 &&
      Math.abs(at.tangentPerParameter[0] + 2 * Math.PI) <= 1e-15 &&
      Math.abs(at.tangentPerParameter[1]) <= 1e-15,
    "oval position and derivative use turn phase",
  );
  const contradictory: IAutoMovieBernsteinCurvePiece64 = {
    primitive: "rationalBezier",
    degree: 0,
    homogeneousNumerator: [[1, 0, 0]],
    weights: [Number.MIN_VALUE],
    controls: [[1, 0, 0]],
  };
  const bad: [string, () => unknown, string][] = [
    [
      "local parameter above one",
      () => engine.evaluateBernstein64(piece, 1.5),
      "local parameter",
    ],
    [
      "unrepresentable derivative",
      () =>
        engine.evaluateBernstein64(
          {
            ...piece,
            controls: [
              [-large, 0, 0],
              [large, 0, 0],
            ],
          },
          0.5,
        ),
      "point and derivative must remain finite",
    ],
    [
      "legacy unresolved denominator underflow",
      () => engine.evaluateBernstein64(rational(1e-200), 0.5),
      "Unresolved product underflow",
    ],
    [
      "unrepresentable piece cache",
      () => engine.evaluateBernstein64(contradictory, 0),
      "Unresolved rational cache quotient",
    ],
    [
      "unrepresentable curve cache",
      () => engine.assertCurve64({ ...line, pieces: [contradictory] }),
      "Unresolved rational cache quotient",
    ],
    [
      "negative curve phase",
      () => engine.evaluateCurve64(line, -1),
      "nonnegative curve parameter",
    ],
    [
      "negative oval phase",
      () => engine.evaluateCurve64(oval, -1),
      "nonnegative curve parameter",
    ],
    [
      "unrepresentable phase-scaled derivative",
      () =>
        engine.evaluateCurve64(
          {
            ...line,
            phaseIntervals: [Number.MIN_VALUE],
          },
          0,
        ),
      "tangent per parameter must remain finite",
    ],
    [
      "unrepresentable oval point",
      () =>
        engine.evaluateCurve64(
          {
            ...oval,
            center: [large, 0, 0],
            radiusU: large,
          },
          0,
        ),
      "oval point and tangent must remain finite",
    ],
  ];
  assert.deepStrictEqual(
    bad
      .filter(([, attempt, message]) => !throwsError(attempt, message))
      .map(([name]) => name),
    [],
    "invalid input and unrepresentable output refusals",
  );
});
