import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPublication,
  IAutoMoviePart,
  IAutoMoviePartModel,
} from "@automovie/interface";
import type { IArchetypePromise } from "./IArchetypePromise";

/**
 * One model the common checker compiles.
 *
 * Closed surfaces, mass, joint limits and sites are checked on every sound
 * model, so a case states only the one or two facts that make its own model
 * right.
 */
export type IArchetypeCase = IArchetypeCase.IBuilt | IArchetypeCase.IFaulty;

/** The two outcomes a case can state. */
export namespace IArchetypeCase {
  /** What both cases state. */
  export interface IBase {
    /** Calls the family's own producer with the inputs the facts are stated for. */
    create: () => IAutoMovieModelDeclaration | IAutoMoviePartModel | IAutoMoviePart;

    /**
     * Joint values the facts are read at, by joint id: degrees for a turn,
     * metres for a slide, and for a ball joint its flexion, abduction and twist.
     * At rest when absent.
     */
    state?: Readonly<Record<string, number | readonly number[]>> | ((model: IAutoMovieModelPublication.IRest) => Readonly<Record<string, number>>);
  }

  /** A model that stands and keeps its promises. */
  export interface IBuilt extends IBase {
    /** What an observer can measure on the model. */
    promises: readonly IArchetypePromise[];

    /** A sound model names no fault. */
    faults?: never;
  }

  /**
   * Inputs, or joint values, that do not fit together: the model is drawn all
   * the same, and says what is wrong with it.
   */
  export interface IFaulty extends IBase {
    /** What the drawn model still measures in spite of its fault. */
    promises?: readonly IArchetypePromise[];

    /**
     * What the model or its `state` must say. A string is the reason that one of
     * the findings must state, so that another fault does not pass for it;
     * `true` takes any finding.
     */
    faults: true | string | IFault;
  }

  /** A reason that several statements of one model can give, and the one that must give it. */
  export interface IFault {
    /** The reason one of the findings must state. */
    reason: string;

    /** Id of the declared part, joint or site the same finding must point at. */
    at: string;
  }
}
