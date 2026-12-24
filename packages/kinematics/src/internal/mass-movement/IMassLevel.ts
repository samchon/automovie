import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassStep } from "./IMassStep";

/** A level movement that was found. */
export interface IMassLevel {
  readonly pieces: readonly IMassPiece[];

  /** Place and speed along x and place and speed along z at the begin of each piece and at the end. */
  readonly states: readonly (readonly number[])[];

  /** x and z of the press point at both ends of each piece, from the drift of the contacts. */
  readonly presses: readonly (readonly [begin: readonly [number, number], end: readonly [number, number]] | null)[];

  /** What bears at both ends of each piece. */
  readonly bounds: readonly (readonly [IMassPress, IMassPress] | null)[];

  readonly steps: readonly ((at: number) => IMassStep)[];
}
