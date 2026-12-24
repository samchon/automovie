import type { IRoutePiece } from "./IRoutePiece";
import type { IRoutePose } from "./IRoutePose";

/** Carry a pose over a share of a piece. */
export function moveRoutePose({ x, z, heading }: IRoutePose, piece: IRoutePiece, share: number = 1): IRoutePose {
  const turn: number = piece.turn * share;
  const from: number = heading + piece.course;
  if (turn === 0) {
    const length: number = piece.length * share;
    return { x: x + length * Math.sin(from), z: z + length * Math.cos(from), heading };
  }
  const radius: number = piece.length / piece.turn;
  return {
    x: x + radius * (Math.cos(from) - Math.cos(from + turn)),
    z: z + radius * (Math.sin(from + turn) - Math.sin(from)),
    heading: heading + turn,
  };
}
