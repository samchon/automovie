import type { IAutoMovieConicFieldJet, IAutoMovieResult, IAutoMovieViewChain, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

/*
 * The view source's chain at one station: guide q on its support line at its
 * extent along the chart axis and its touch offset (the `v` of the `+u`/`-u`
 * guides, the `u` of the `+v`/`-v` guides) across it, tangent along that line
 * in increasing phase; then quarter q's split points in order, each at its (u,
 * v) with the tangent at its angle; the arcs' shoulders in chain order (the
 * quarter's own shoulder for the arc leaving its guide, each split point's
 * shoulder for the arc it starts).
 */
export function controls(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
  touch: readonly IAutoMovieViewSectionField.IStationJet[] | undefined,
  quarters: readonly (readonly (readonly IAutoMovieViewSectionField.IStationJet[])[])[] | undefined,
): IAutoMovieResult<IAutoMovieViewChain.IFieldInput> {
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4) ||
    (quarters !== undefined &&
      (quarters.length !== 4 ||
        quarters.some((list: readonly (readonly IAutoMovieViewSectionField.IStationJet[])[]): boolean =>
          list.some((split: readonly IAutoMovieViewSectionField.IStationJet[]): boolean => split.length !== 4),
        )))
  )
    return {
      success: false,
      reason:
        "a chain section needs four extents, shoulders and touch offsets and four quarters of four-role split points",
    };
  type R = IAutoMovieConicFieldJet.IJet;
  function constant(c: number): R {
    return [c, 0, 0, 0, 0, 0];
  }
  function negate(j: R): R {
    return [-j[0], -j[1], -j[2], -j[3], -j[4], -j[5]];
  }
  function across(q: number): R {
    return touch === undefined
      ? constant(0)
      : AutoMovieEngineConicFieldJet.fromStation(touch[q]!);
  }
  const guides: [R, R][] = [
    [AutoMovieEngineConicFieldJet.fromStation(extents[0]!), across(0)],
    [across(1), AutoMovieEngineConicFieldJet.fromStation(extents[1]!)],
    [negate(AutoMovieEngineConicFieldJet.fromStation(extents[2]!)), across(2)],
    [across(3), negate(AutoMovieEngineConicFieldJet.fromStation(extents[3]!))],
  ];
  const lines: [number, number][] = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ];
  const points: [R, R][] = [];
  const tangents: [R, R][] = [];
  const pieces: R[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push([constant(lines[q]![0]), constant(lines[q]![1])]);
    pieces.push(AutoMovieEngineConicFieldJet.fromStation(shoulders[q]!));
    for (const split of quarters?.[q] ?? []) {
      const [u, v, angle, shoulder] = split as readonly [
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
      ];

      // cos and sin of the angle's station jet, by the chain rule.
      const [a, a1, a2] = angle;
      const c: number = Math.cos(a);
      const s: number = Math.sin(a);
      points.push([
        AutoMovieEngineConicFieldJet.fromStation(u),
        AutoMovieEngineConicFieldJet.fromStation(v),
      ]);
      tangents.push([
        AutoMovieEngineConicFieldJet.fromStation([
          c,
          -s * a1,
          -c * a1 * a1 - s * a2,
        ]),
        AutoMovieEngineConicFieldJet.fromStation([
          s,
          c * a1,
          -s * a1 * a1 + c * a2,
        ]),
      ]);
      pieces.push(AutoMovieEngineConicFieldJet.fromStation(shoulder));
    }
  }
  return { success: true, value: { points, tangents, shoulders: pieces } };
}
