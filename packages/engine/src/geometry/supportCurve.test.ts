import { AutoMovieEngineCurve } from "@automovie/engine";
import type { IAutoMovieGenerateSupportCurve64 } from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("support curve matches closed-form support lengths and retains the exact turn intervals", (): void => {
  const generate = AutoMovieEngineCurve.generateSupportCurve64;
  const ring: IAutoMovieGenerateSupportCurve64.IProps = {
    name: "ring",
    harmonics: [{ cosine: 10, sine: 0 }],
    spans: 4,
  };
  const fit = generate(ring);
  assert.deepStrictEqual(
    [
      fit.curve.unit,
      fit.curve.phaseUnit,
      fit.curve.closed,
      fit.curve.phaseIntervals,
      fit.curve.spans[0]?.[0],
      fit.curve.spans[3]?.[3],
    ],
    ["mm", "turn", true, [0.25, 0.25, 0.25, 0.25], [10, 0, 0], [10, 0, 0]],
    "closed millimetre curve at quarter-turn phases",
  );
  const estimateFactor = (Math.SQRT2 * (Math.PI / 2) ** 4) / 384;
  assert(
    Math.abs(fit.analyticPerimeter - 20 * Math.PI) <= 1e-12 &&
      fit.minimumRadiusLowerEstimate === 10 &&
      Math.abs(fit.approximationErrorEstimate - 10 * estimateFactor) <= 1e-12 &&
      Math.abs(fit.curve.spans[0]![1][2] - (5 * Math.PI) / 3) <= 1e-12,
    "circle perimeter, radius, Hermite estimate and tangent",
  );
  const harmonic = generate({
    ...ring,
    harmonics: [
      { cosine: 10, sine: 0 },
      { cosine: 3, sine: -4 },
      { cosine: 0.5, sine: 0 },
    ],
  });
  assert.deepStrictEqual(
    harmonic.curve.spans[0]?.[0],
    [13.5, 0, -4],
    "translated harmonic endpoint",
  );
  assert(
    Math.abs(
      harmonic.minimumRadiusLowerEstimate - (8.5 - (3 * Math.PI) / 16),
    ) <= 1e-12 &&
      Math.abs(harmonic.approximationErrorEstimate - 31 * estimateFactor) <=
        1e-12,
    "curvature margin and derivative estimate",
  );
  const huge: number = 2.5e307;
  const large = generate({ ...ring, harmonics: [{ cosine: huge, sine: 0 }] });
  assert(
    Math.abs(large.analyticPerimeter / huge - 2 * Math.PI) <= 1e-12 &&
      Math.abs(large.approximationErrorEstimate / huge - estimateFactor) <=
        1e-12 &&
      large.minimumRadiusLowerEstimate === huge &&
      large.curve.spans.every((span) =>
        span.every((point) => point.every(Number.isFinite)),
      ),
    "representable large-circle coefficients",
  );
  const invalid: [string, IAutoMovieGenerateSupportCurve64.IProps, string][] = [
    ...[2, 6, 8192].map(
      (spans): [string, IAutoMovieGenerateSupportCurve64.IProps, string] => [
        String(spans),
        { ...ring, spans },
        "bounded power-of-two partition",
      ],
    ),
    [
      "unresolved positive curvature",
      {
        ...ring,
        harmonics: [
          { cosine: 10, sine: 0 },
          { cosine: 0, sine: 0 },
          { cosine: 5, sine: 0 },
        ],
      },
      "Positive curvature radius remains unresolved",
    ],
    [
      "unrepresentable perimeter",
      { ...ring, harmonics: [{ cosine: 4e307, sine: 0 }] },
      "qualifications must remain finite",
    ],
  ];
  assert.deepStrictEqual(
    invalid
      .filter(
        ([, input, message]) => !throwsError(() => generate(input), message),
      )
      .map(([name]) => name),
    [],
    "declared and computed boundary failures",
  );
});
