import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftViewRead } from "../../../geometry/loft/IAutoMovieLoftViewRead";
import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { lists } from "./lists";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

const GUIDE_TANGENTS: readonly AutoMovieVector2Tuple[] = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];

/**
 * Build a value-only view source's primal chain inputs directly from scalars,
 * matching `AutoMovieCoreViewChain.primal(valued(inputs))` bit for bit without
 * lifting every scalar into 3- and 6-element AD arrays.
 */
export function controls0(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieResult<IAutoMovieViewChain.IInput, IAutoMovieGeometryError, null> {
  const quarters: IAutoMovieResult<
    readonly (readonly number[][])[] | undefined,
    IAutoMovieGeometryError,
    null
  > = lists(inputs.splits, inputs.pieces);
  if (!quarters.success) return quarters;
  const extents: readonly number[] = inputs.extents;
  const shoulders: readonly number[] = inputs.shoulders;
  const touch: readonly number[] | undefined = inputs.touch;
  const qs: readonly (readonly number[][])[] | undefined = quarters.value;
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4) ||
    (qs !== undefined &&
      (qs.length !== 4 ||
        qs.some((list: readonly number[][]): boolean =>
          list.some((split: readonly number[]): boolean => split.length !== 4),
        )))
  )
    return refuseGeometry(
      "surface",
      "a chain section needs four extents, shoulders and touch offsets and four quarters of four-role split points",
    );

  const t0: number = touch === undefined ? 0 : touch[0]!;
  const t1: number = touch === undefined ? 0 : touch[1]!;
  const t2: number = touch === undefined ? 0 : touch[2]!;
  const t3: number = touch === undefined ? 0 : touch[3]!;
  const guides: readonly AutoMovieVector2Tuple[] = [
    [extents[0]!, t0],
    [t1, extents[1]!],
    [-extents[2]!, t2],
    [t3, -extents[3]!],
  ];
  const points: AutoMovieVector2Tuple[] = [];
  const tangents: AutoMovieVector2Tuple[] = [];
  const pieces: number[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push(GUIDE_TANGENTS[q]!);
    pieces.push(shoulders[q]!);
    const list: readonly number[][] | undefined = qs?.[q];
    if (list !== undefined) {
      for (let i: number = 0; i < list.length; ++i) {
        const split: readonly number[] = list[i]!;
        const angle: number = split[2]!;
        points.push([split[0]!, split[1]!]);
        tangents.push([cosBinary64(angle), sinBinary64(angle)]);
        pieces.push(split[3]!);
      }
    }
  }
  return {
    ...quarters,
    value: { points, tangents, shoulders: pieces },
  };
}
