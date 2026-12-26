import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConicFieldJet } from "../../../geometry/curve/AutoMovieGeometryConicFieldJet";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Build the view source's chain controls at one station.
 *
 * Each quarter contributes its guide on its support line, tangent in increasing
 * phase, then its split points in order with their tangents. Shoulders follow
 * chain order: the quarter's own for the arc leaving its guide, then each split
 * point's.
 */
export function controls(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
  touch: readonly IAutoMovieViewSectionField.IStationJet[] | undefined,
  quarters: readonly (readonly (readonly IAutoMovieViewSectionField.IStationJet[])[])[] | undefined,
): IAutoMovieResult<IAutoMovieViewChain.IFieldInput, IAutoMovieGeometryError, null> {
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4) ||
    (quarters !== undefined &&
      (quarters.length !== 4 ||
        quarters.some((
          list: readonly (readonly IAutoMovieViewSectionField.IStationJet[])[],
        ): boolean =>
          list.some((
            split: readonly IAutoMovieViewSectionField.IStationJet[],
          ): boolean => split.length !== 4),
        )))
  )
    return refuseGeometry("surface", "a chain section needs four extents, shoulders and touch offsets and four quarters of four-role split points");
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
      : AutoMovieGeometryConicFieldJet.fromStation(touch[q]!);
  }
  const guides: [R, R][] = [
    [AutoMovieGeometryConicFieldJet.fromStation(extents[0]!), across(0)],
    [across(1), AutoMovieGeometryConicFieldJet.fromStation(extents[1]!)],
    [negate(AutoMovieGeometryConicFieldJet.fromStation(extents[2]!)), across(2)],
    [across(3), negate(AutoMovieGeometryConicFieldJet.fromStation(extents[3]!))],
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
    pieces.push(AutoMovieGeometryConicFieldJet.fromStation(shoulders[q]!));
    for (const split of quarters?.[q] ?? []) {
      const [u, v, angle, shoulder] = split as readonly [
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
        IAutoMovieViewSectionField.IStationJet,
      ];

      // cos and sin of the angle's station jet, by the chain rule.
      const [a, a1, a2] = angle;
      const c: number = cosBinary64(a);
      const s: number = sinBinary64(a);
      points.push([
        AutoMovieGeometryConicFieldJet.fromStation(u),
        AutoMovieGeometryConicFieldJet.fromStation(v),
      ]);
      tangents.push([
        AutoMovieGeometryConicFieldJet.fromStation([
          c,
          -s * a1,
          -c * a1 * a1 - s * a2,
        ]),
        AutoMovieGeometryConicFieldJet.fromStation([
          s,
          c * a1,
          -s * a1 * a1 + c * a2,
        ]),
      ]);
      pieces.push(AutoMovieGeometryConicFieldJet.fromStation(shoulder));
    }
  }
  return { success: true, value: { points, tangents, shoulders: pieces } };
}
