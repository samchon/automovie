import type { IAdditionWork } from "./IAdditionWork";
import type { IDrawnPart } from "./IDrawnPart";

/** A coordinate with all that is added to it. */
export interface IAdditionSlot {
  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate in the body's rig. */
  readonly coordinate: number;

  /** The additions on it. */
  readonly uses: readonly IAdditionSlot.IUse[];

  /** The draws on it. */
  readonly drawn: readonly IDrawnPart[];
}
export namespace IAdditionSlot {
  /** One addition on the coordinate. */
  export interface IUse {
    /** The addition. */
    readonly work: IAdditionWork;

    /** Units of the coordinate at a law of 1. */
    readonly weight: number;

    /** Seconds by which it follows the law. */
    readonly delay: number;
  }
}
