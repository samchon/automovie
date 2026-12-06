import type { IPiece } from "./IPiece";

/*
 * The travel nearest rest at which one panel's leaf meets a piece, or null
 * when it never does.
 */
export type Sweep = (piece: IPiece) => number | null;
