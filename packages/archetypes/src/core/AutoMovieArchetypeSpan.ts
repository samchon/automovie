import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "./AutoMovieArchetype";

/**
 * A taut line between two frames of a model that move apart: a bowstring from a
 * limb tip to the nock, a sling's cord from the hand to the pouch, a trace from
 * a collar to a cart.
 *
 * A span is a round part, a cylinder of its radius, attached to two part-local
 * points or affordance origins. An explicit held overhang extends the line
 * beyond an affordance and keeps that grip's line axis on the span. After every
 * pose its ends and held frames are resolved together. Mass counts at rest
 * only, as `AutoMovieArchetype.body` documents. A stated rest length reports
 * slack when the drawn length is shorter; it does not simulate a hanging cord.
 */
export namespace AutoMovieArchetypeSpan {
  /** Where one end of a span is attached. */
  export type IEnd = IAutoMovieCompiledModel.ILineEnd;

  /** An endpoint fixed to a point in a part's local frame. */
  export type IPartEnd = IAutoMovieCompiledModel.ILinePartEnd;

  /** An endpoint fixed to an affordance's origin. */
  export type IAffordanceEnd = IAutoMovieCompiledModel.ILineAffordanceEnd;

  /** A span as an archetype records it. */
  export type ISpan = IAutoMovieCompiledModel.ILine;

  /** A span at one pose. */
  export interface IState {
    /** Where the first end is, in the model's space, metres. */
    from: IAutoMovieVector3;

    /** Where the second end is, metres. */
    to: IAutoMovieVector3;

    /** The distance between the ends, the line's drawn length, metres. */
    length: number;

    /**
     * Whether the ends are closer than the rest length; false for a line that
     * states none.
     */
    slack: boolean;
  }

  /** Span geometry and held contact frames resolved from the same pose. */
  export interface IPose {
    /** Posed parts with each declared line rebuilt at its endpoints. */
    parts: IAutoMovieModelPart[];
    /** Original contact semantics with explicitly held axes aligned to the line. */
    affordances: IAutoMovieAffordance[];
  }

  /** Resolves the line geometry and held frames for one posed model. */
  export type Pose = (
    parts: IAutoMovieModelPart[],
    affordances: IAutoMovieAffordance[],
  ) => AutoMovieArchetype.IAdmission<IPose>;
}
