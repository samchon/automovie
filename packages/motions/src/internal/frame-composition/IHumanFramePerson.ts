import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanFrameSegment } from "./IHumanFrameSegment";

/** What a frame read takes of a person. */
export interface IHumanFramePerson
  extends Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "initial" | "standing" | "ready" | "entered" | "idle"
  > {
  /** The person's placed actions in film order. */
  segments: readonly IHumanFrameSegment[];

  /**
   * The settlement pass that holds the person, set with `ready` and cleared
   * with it: its reader, the selector it settles by, and how it settles an
   * action by index, so a read that already found the shown action settles it
   * without looking it up again.
   */
  settlement?: IHumanFramePerson.ISettlement | undefined;
}
export namespace IHumanFramePerson {
  /** A settlement pass's hold on a person. */
  export interface ISettlement {
    /** The reader the pass installed as `ready`. */
    readonly ready: NonNullable<IHumanFramePerson["ready"]>;

    /** The selector the pass settles by. */
    readonly selector: NonNullable<IHumanFramePerson["entered"]>;

    /** Settle every action through an index. */
    readonly ensure: (index: number) => void;
  }
}
