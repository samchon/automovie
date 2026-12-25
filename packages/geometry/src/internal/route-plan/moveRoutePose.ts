import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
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
  if (turn === 0) {
    const length: number = piece.length * share;
    return {
      x: x + length * sinBinary64(from),
      z: z + length * cosBinary64(from),
      heading,
    };
  }
  const radius: number = piece.length / piece.turn;
  return {
    x: x + radius * (cosBinary64(from) - cosBinary64(from + turn)),
    z: z + radius * (sinBinary64(from + turn) - sinBinary64(from)),
    heading: heading + turn,
  };
}
