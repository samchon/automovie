import type { IScoreJump } from "./IScoreJump";

/** What one bar says about the order in which the bars are played. */
export interface IScoreRepeat {
  /** Whether a repeated section starts with it. */
  forward: boolean;

  /** The repeat that ends with it, or null. */
  backward: IScoreRepeat.IBackward | null;

  /** Times through its section on which it is played; null outside an ending. */
  endings: readonly number[] | null;

  /** Names of the segno signs at its start. */
  readonly segno: string[];

  /** Names of the coda signs at its start. */
  readonly coda: string[];

  /** Jump to the first bar, or null. */
  dacapo: IScoreJump | null;

  /** Jump to the segno of its name, or null. */
  dalsegno: IScoreJump | null;

  /** Jump to the coda of its name, or null. */
  tocoda: IScoreJump | null;

  /** End of the piece, or null. */
  fine: IScoreJump | null;
}
export namespace IScoreRepeat {
  /** A repeat back to the start of the section. */
  export interface IBackward {
    /** How often the section is played; null when it is not written. */
    readonly times: number | null;

    /** Whether it is taken again after a jump. */
    readonly afterJump: boolean;
  }
}
