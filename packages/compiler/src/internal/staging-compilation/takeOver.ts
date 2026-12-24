import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsCoordinateTolerance } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import { stagingFinding } from "./stagingFinding";

/**
 * Let a base go on from where the way between two targets has led a freedom.
 *
 * What is left between both runs out over the ramp of the base, in value and in rate.
 * Without a ramp it runs out until the next bend of the base, because a played motion has no
 * jump. A difference above the tolerance is told then.
 *
 * @param pieces The curves of the body, with a break of the freedom at `second`.
 * @param ramp Seconds that the base states for it, or 0.
 */
export function takeOver(props: {
  readonly passes: Pick<IPasses, "foldMotion" | "tell">;
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: IAutoMovieResolvedPieces;
  readonly freedom: "root" | number;
  readonly second: number;
  readonly ramp: number;
}): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { staging, pieces, freedom, second, ramp } = props;
  const { tolerance } = staging.staging;
  const { id, rig } = staging.bodies[pieces.body]!;
  const { start, end }: IAutoMovieMotionInterval = pieces.interval;
  if (second <= start || end <= second) return { success: true, value: pieces };
  const curves: readonly (readonly [IAutoMovieStagedCurve, number])[] = (
    freedom === "root"
      ? ([
          [pieces.place, tolerance.distance],
          [pieces.attitude, AutoMovieGeometryMath.radians(tolerance.angle) / 2],
        ] as const)
      : ([[pieces.coordinates[freedom]!, AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate: freedom, tolerance })]] as const)
  ).flatMap(([curve, most]) => (curve === null ? [] : [[curve, most] as const]));

  const faded: IAutoMovieStagedCurve[] = [];
  let isTold: boolean = ramp > 0;
  const until: number =
    ramp > 0
      ? Math.min(end, second + ramp)
      : Math.min(
          end,
          ...curves.flatMap(([{ times }]) => times.find((one) => one > second) ?? []),
        );
  for (const [curve, most] of curves) {
    const { width } = curve;
    const [left, right, leftRate, rightRate] = [0, 1, 2, 3].map(
      () => new Float64Array(width),
    ) as [
      Float64Array, Float64Array, Float64Array, Float64Array,
    ];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      "left",
      left,
      leftRate,
      0,
    );
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      "right",
      right,
      rightRate,
      0,
    );
    // Both signs of all four numbers are one attitude.
    const sign: number = curve.kind === "attitude" && left.reduce((
      sum,
      one,
      c,
    ) => sum + one * right[c]!, 0) < 0
      ? -1
      : 1;
    const apart: number = Math.max(
      ...left.map((one, c) => Math.abs(sign * one - right[c]!)),
    );
    if (!isTold && apart > most) {
      isTold = true;
      props.passes.tell(
        stagingFinding({
          kind: "conflict",
          segments: ["bodies", pieces.body],
          value: Array.from(right),
          expected: `A base that begins at ${Array.from(left, (one) => sign * one).join(", ")}, or one with a ramp`,
          reason: `${nameOf(id, rig, freedom)} has come to ${Array.from(left, (one) => sign * one).join(", ")} at ${second} s, and what is stated from there on begins at ${Array.from(right).join(", ")}. The difference runs out until ${until} s.`,
          fix: "Begin the base at the value that is there, or state the seconds of its ramp.",
        }),
      );
    }
    const coefficients: Float64Array = new Float64Array(4 * width);
    for (let c: number = 0; c < width; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * c, until - second, sign * left[c]! - right[c]!, sign * leftRate[c]! - rightRate[c]!, 0, 0,
      );
    faded.push({
      kind: curve.kind,
      width,
      times: Float64Array.of(second, until),
      coefficients,
    });
  }
  if (faded.every(({ coefficients }) => coefficients.every((one) => one === 0)))
    return { success: true, value: pieces };
  const folded: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = props.passes.foldMotion(
    {
      pieces: [pieces],
      corrections: [
        {
          body: pieces.body,
          interval: { start: second, end: until },
          holder: pieces.holder,
          place: freedom === "root" ? faded[0]! : null,
          attitude: freedom === "root" ? faded[1]! : null,
          coordinates: pieces.coordinates.map(
            (_, coordinate) => (coordinate === freedom ? faded[0]! : null),
          ),
          still: new Float64Array(pieces.still.length),
        },
      ],
      demand: null,
      tolerance,
    },
  );
  return folded.success ? { success: true, value: folded.value[0]! } : folded;
}

function nameOf(
  id: string,
  rig: IAutoMovieResolvedStaging["bodies"][number]["rig"],
  freedom: "root" | number,
): string {
  if (freedom === "root") return `The root of ${id}`;
  const { of, axis } = rig.coordinates[freedom]!;
  return `${of}${axis === null ? "" : `.${axis}`} of ${id}`;
}
