import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieHumanLegAxis, IAutoMovieHumanLegCentreLine, IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import { humanLegAxisFrameAt } from "../leg-axis/humanLegAxisFrameAt";

/**
 * The centre line.
 *
 * @param input The frames and the three places.
 * @returns The chart origin's offset from the frame origin at a station,
 *   `[along u, along v]` mm.
 */
export function humanLegCentreLineOf(
  input: IAutoMovieHumanLegCentreLine.IInput,
): IAutoMovieHumanLegCentreLine.OfResult {
  function offset(a: IAutoMovieHumanLegCentreLine.IAnchor): [number, number] {
    const f: IAutoMovieHumanLegAxis.IFrame = humanLegAxisFrameAt(
      input.frames,
      a.at,
    );
    const d: number[] = [
      a.point[0] - f.origin[0],
      0,
      a.point[1] - f.origin[2],
    ];
    return [d[0]! * f.u[0] + d[2]! * f.u[2], d[0]! * f.v[0] + d[2]! * f.v[2]];
  }
  const low: [number, number] = offset(input.ankle);
  const high: [number, number] = offset(input.crotch);

  // Forward, the line also passes the mass prior's centres along the
  // segments; sideways the prior says nothing, and the line runs through the
  // three places alone.
  const forward: IOfForwardItem[] = [
    { at: input.ankle.at, offset: low[0] },
    ...input.mass.filter(
      (m: { at: number; offset: number }): boolean =>
        m.at > input.ankle.at && m.at < input.crotch.at,
    ),
    { at: input.knee, offset: 0 },
    { at: input.crotch.at, offset: high[0] },
  ].sort(
    (
      a: { at: number; offset: number },
      b: { at: number; offset: number },
    ): number => a.at - b.at,
  );
  const u: IAutoMovieNaturalCubicSpline = AutoMovieEngineNaturalSpline.create(
    forward.map((m: { at: number; offset: number }): number => m.at),
    forward.map((m: { at: number; offset: number }): number => m.offset),
  );
  const v: IAutoMovieNaturalCubicSpline = AutoMovieEngineNaturalSpline.create(
    [input.ankle.at, input.knee, input.crotch.at],
    [low[1], 0, high[1]],
  );
  return (s: number): [number, number] => [
    AutoMovieEngineNaturalSpline.evaluate(u, s),
    AutoMovieEngineNaturalSpline.evaluate(v, s),
  ];
}

interface IOfForwardItem {
  at: number;
  offset: number;
}
