import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

import type { ChainScalarJet1 } from "../../conic/engineViewChain/ChainScalarJet1";
import type { IChainFieldInput1 } from "../../conic/engineViewChain/IChainFieldInput1";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

const ZERO_JET1: ChainScalarJet1 = [0, 0];
const GUIDE_TANGENTS1: readonly (readonly [ChainScalarJet1, ChainScalarJet1])[] = [
  [
    [0, 0],
    [1, 0],
  ],
  [
    [-1, 0],
    [0, 0],
  ],
  [
    [0, 0],
    [-1, 0],
  ],
  [
    [1, 0],
    [0, 0],
  ],
];

/**
 * Build a view source's first-order (`D1`) chain controls at one station using
 * 2-element `[value, ds]` jets instead of 6-element AD arrays.
 */
export function controls1(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
  touch: readonly IAutoMovieViewSectionField.IStationJet[] | undefined,
  quarters:
    | readonly (readonly (readonly IAutoMovieViewSectionField.IStationJet[])[])[]
    | undefined,
): IAutoMovieResult<IChainFieldInput1, IAutoMovieGeometryError, null> {
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4) ||
    (quarters !== undefined &&
      (quarters.length !== 4 ||
        quarters.some(
          (
            list: readonly (readonly IAutoMovieViewSectionField.IStationJet[])[],
          ): boolean =>
            list.some(
              (split: readonly IAutoMovieViewSectionField.IStationJet[]): boolean =>
                split.length !== 4,
            ),
        )))
  )
    return refuseGeometry(
      "surface",
      "a chain section needs four extents, shoulders and touch offsets and four quarters of four-role split points",
    );

  function across(q: number): ChainScalarJet1 {
    if (touch === undefined) return ZERO_JET1;
    const t: IAutoMovieViewSectionField.IStationJet = touch[q]!;
    return [t[0], t[1]];
  }
  const e0: IAutoMovieViewSectionField.IStationJet = extents[0]!;
  const e1: IAutoMovieViewSectionField.IStationJet = extents[1]!;
  const e2: IAutoMovieViewSectionField.IStationJet = extents[2]!;
  const e3: IAutoMovieViewSectionField.IStationJet = extents[3]!;
  const guides: readonly (readonly [ChainScalarJet1, ChainScalarJet1])[] = [
    [[e0[0], e0[1]], across(0)],
    [across(1), [e1[0], e1[1]]],
    [[-e2[0], -e2[1]], across(2)],
    [across(3), [-e3[0], -e3[1]]],
  ];
  const points: [ChainScalarJet1, ChainScalarJet1][] = [];
  const tangents: [ChainScalarJet1, ChainScalarJet1][] = [];
  const pieces: ChainScalarJet1[] = [];
  for (let q: number = 0; q < 4; ++q) {
    const g: readonly [ChainScalarJet1, ChainScalarJet1] = guides[q]!;
    const gt: readonly [ChainScalarJet1, ChainScalarJet1] = GUIDE_TANGENTS1[q]!;
    const sh: IAutoMovieViewSectionField.IStationJet = shoulders[q]!;
    points.push([g[0], g[1]]);
    tangents.push([gt[0], gt[1]]);
    pieces.push([sh[0], sh[1]]);
    const list:
      | readonly (readonly IAutoMovieViewSectionField.IStationJet[])[]
      | undefined = quarters?.[q];
    if (list !== undefined) {
      for (let i: number = 0; i < list.length; ++i) {
        const split: readonly IAutoMovieViewSectionField.IStationJet[] =
          list[i]!;
        const u: IAutoMovieViewSectionField.IStationJet = split[0]!;
        const v: IAutoMovieViewSectionField.IStationJet = split[1]!;
        const angle: IAutoMovieViewSectionField.IStationJet = split[2]!;
        const shoulder: IAutoMovieViewSectionField.IStationJet = split[3]!;
        const a: number = angle[0];
        const a1: number = angle[1];
        const c: number = Math.cos(a);
        const s: number = Math.sin(a);
        points.push([
          [u[0], u[1]],
          [v[0], v[1]],
        ]);
        tangents.push([
          [c, -s * a1],
          [s, c * a1],
        ]);
        pieces.push([shoulder[0], shoulder[1]]);
      }
    }
  }
  return { success: true, value: { points, tangents, shoulders: pieces } };
}
