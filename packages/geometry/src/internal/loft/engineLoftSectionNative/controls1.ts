import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { ChainScalarJet1 } from "../../conic/engineViewChain/ChainScalarJet1";
import type { IChainFieldInput1 } from "../../conic/engineViewChain/IChainFieldInput1";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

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
 * Build a view source's first-order chain controls at one station. The
 * compiler reads only the first two slots and packs them before returning
 * its reader, so unchanged controls can borrow the input tuples directly.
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
              (
                split: readonly IAutoMovieViewSectionField.IStationJet[],
              ): boolean =>
                split.length !== 4,
            ),
        )))
  )
    return refuseGeometry(
      "surface",
      "a chain section needs four extents, shoulders and touch offsets and four quarters of four-role split points",
    );

  const e0: IAutoMovieViewSectionField.IStationJet = extents[0]!;
  const e1: IAutoMovieViewSectionField.IStationJet = extents[1]!;
  const e2: IAutoMovieViewSectionField.IStationJet = extents[2]!;
  const e3: IAutoMovieViewSectionField.IStationJet = extents[3]!;
  const guides: readonly (readonly [ChainScalarJet1, ChainScalarJet1])[] = [
    [e0, touch?.[0] ?? ZERO_JET1],
    [touch?.[1] ?? ZERO_JET1, e1],
    [[-e2[0], -e2[1]], touch?.[2] ?? ZERO_JET1],
    [touch?.[3] ?? ZERO_JET1, [-e3[0], -e3[1]]],
  ];
  const points: (readonly [ChainScalarJet1, ChainScalarJet1])[] = [];
  const tangents: (readonly [ChainScalarJet1, ChainScalarJet1])[] = [];
  const pieces: ChainScalarJet1[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push(GUIDE_TANGENTS1[q]!);
    pieces.push(shoulders[q]!);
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
        const c: number = cosBinary64(a);
        const s: number = sinBinary64(a);
        points.push([u, v]);
        tangents.push([
          [c, -s * a1],
          [s, c * a1],
        ]);
        pieces.push(shoulder);
      }
    }
  }
  return { success: true, value: { points, tangents, shoulders: pieces } };
}
