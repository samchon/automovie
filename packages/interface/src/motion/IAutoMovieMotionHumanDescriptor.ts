import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanInterruptRow } from "./IAutoMovieMotionHumanInterruptRow";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * What the grammar reads about an action before it prepares one. It is data,
 * kept in one table per domain beside the templates it describes.
 *
 * Modeled on three.js `AnimationClip` and `AnimationAction`: what a motion is
 * stays apart from how one playing of it is mixed.
 *
 * @template P The template's parameters.
 */
export interface IAutoMovieMotionHumanDescriptor<P extends object = object> {
  /** The action's name. */
  name: AutoMovieMotionHumanActionKey;

  /** The family a cut row names it by; its name when absent. */
  family?: AutoMovieMotionHumanActionKey;

  /** Parameters a row fixes; none when absent. */
  fixed?: Readonly<Partial<P>>;

  /** The cuts it may be cut into, by target. */
  interrupts: IAutoMovieMotionHumanDescriptor.Cuts;

  /** The cuts it accepts, by source; the source's alone when absent. */
  accepts?: IAutoMovieMotionHumanDescriptor.Cuts;

  /** The channels an overlay may take; none when absent. */
  yields?: readonly AutoMovieMotionHumanChannelClaim[];

  /** Whether it is performed over another action; false when absent. */
  overlay?: boolean;

  /** Whether the physical policy may move it; false when absent. */
  physical?: boolean;

  /** The balance it keeps by default; none when absent. */
  balance?: IAutoMovieMotionHumanBalance;

  /** The skill differences its studies measured; none when absent. */
  discipline?: IAutoMovieMotionHumanVariation.IDiscipline;

  /** What it needs of the grasp taken before it; nothing when absent. */
  demands?: readonly IAutoMovieMotionHumanDescriptor.IDemand<P>[];

  /** What it plants on a surface; nothing when absent. */
  plants?: IAutoMovieMotionHumanDescriptor.IPlant<P>;

  /** What it catches; nothing when absent. */
  catches?: IAutoMovieMotionHumanDescriptor.ICatch<P>;

  /** The parameters that name a performer or entity it reads. */
  reads?: readonly IAutoMovieMotionHumanDescriptor.Parameter<P>[];
}

/** A descriptor's parts. Each names parameters instead of computing them. */
export namespace IAutoMovieMotionHumanDescriptor {
  /** Cuts by the other action, or by `any`. */
  export type Cuts = Readonly<
    Partial<
      Record<
        AutoMovieMotionHumanActionKey | "any",
        readonly IAutoMovieMotionHumanInterruptRow[]
      >
    >
  >;

  /** A parameter's name. */
  export type Parameter<P extends object = object> = Extract<keyof P, string>;

  /** A tool's point that must reach a target after the grasp. */
  export interface IDemand<P extends object = object> {
    /** The parameter that names the held prop. */
    prop: Parameter<P>;

    /** The prop's working point. */
    point: string;

    /** The parameter that names the target. */
    target: Parameter<P>;

    /** The greatest miss accepted, metres. */
    bound: number;
  }

  /** A held prop's end set on a surface. */
  export interface IPlant<P extends object = object> {
    /** The parameter that names the prop. */
    prop: Parameter<P>;

    /** The prop's planted site. */
    end: string;

    /** The prop's lean from upright, degrees. */
    lean: number;
  }

  /** A prop taken out of flight. */
  export interface ICatch<P extends object = object> {
    /** The parameter that names the prop. */
    prop: Parameter<P>;

    /** The hands that catch. */
    hands: readonly AutoMovieHumanSide[];
  }
}
