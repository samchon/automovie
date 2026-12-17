import type { IAutoMovieMotionHumanActionContext } from "../human/action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanCustody } from "../human/custody/IAutoMovieMotionHumanCustody";

/**
 * Resolve the lead hand at entry only after the supporting stance is ready.
 * The opposite hand can then support the prop on the active body layers.
 */
export interface IAutoMovieMotionHumanPartMoveHeld<
  Instant extends string = string,
> {
  /** Admit the hold before reading the motion request. */
  readonly type: "moveHeld";

  /** The entry owner and the hold it must provide. */
  readonly held: {
    /** Original action context, before any additional support layers. */
    readonly context: IAutoMovieMotionHumanActionContext;
    /** Name of the held prop. */
    readonly prop: string;
    /** Input name for a missing hold. */
    readonly axis: string;
    /** Required leading side. Omission accepts either hand. */
    readonly side?: IAutoMovieMotionHumanCustody.IMove<Instant>["lead"];
  };

  /** The path and optional second grip, read only on admission. */
  readonly props: Omit<IAutoMovieMotionHumanCustody.IMove<Instant>, "phases" | "prop" | "lead" | "support"> & {
    /** The opposite hand's grip. */
    readonly support?: Omit<IAutoMovieMotionHumanCustody.ISupport<Instant>, "side">;
  };
}
