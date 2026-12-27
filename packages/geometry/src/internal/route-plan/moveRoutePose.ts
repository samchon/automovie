import { writeSineCosine } from "../binary64/binary64Operations";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";

/** Carry a pose over a share of a piece. */
export function moveRoutePose(
  { x, z, heading }: IRoutePose,
  piece: IRoutePiece,
  share: number = 1,
): IRoutePose {
  const turn: number = piece.turn * share;
  const from: number = heading + piece.course;
  writeSineCosine(from, FACING, 0);
  const sine: number = FACING[0]!;
  const cosine: number = FACING[1]!;
  if (turn === 0) {
    const length: number = piece.length * share;
    return { x: x + length * sine, z: z + length * cosine, heading };
  }
  const radius: number = piece.length / piece.turn;
  writeSineCosine(from + turn, FACING, 0);
  return {
    x: x + radius * (cosine - FACING[1]!),
    z: z + radius * (FACING[0]! - sine),
    heading: heading + turn,
  };
}

/** Holds one sine and cosine from their writing until they are read, within one call. */
const FACING: Float64Array = new Float64Array(2);
