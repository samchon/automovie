import type { IAutoMovieModelDeclaration, IAutoMovieModelPublication } from "@automovie/interface";
import type { IArchetypePromise } from "./IArchetypePromise";

/**
 * One model the common checker compiles.
 *
 * Closed surfaces, mass, joint limits and sites are checked on every model, so a
 * case states only the one or two facts that make its own model right.
 */
export type IArchetypeCase = IArchetypeCase.IBuilt | IArchetypeCase.IRefused;

/** The two outcomes a case can state. */
export namespace IArchetypeCase {
  /** What both cases state. */
  export interface IBase {
    /** Calls the family's own producer with the inputs the facts are stated for. */
    create: () => IAutoMovieModelDeclaration;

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

    /** A model that stands is not refused. */
    refused?: never;
  }

  /** Inputs, or joint values, that the model must refuse. */
  export interface IRefused extends IBase {
    /** A refused model has nothing to measure. */
    promises?: never;

    /**
     * Marks the case; the model or its `state` must return a finding. A string is
     * the reason one of the findings must state, so that a refusal for another
     * reason does not pass; `true` takes any finding.
     */
    refused: true | string | IRefusal;
  }

  /** A reason that several statements of one model can give, and the one that must give it. */
  export interface IRefusal {
    /** The reason one of the findings must state. */
    reason: string;

    /** Id of the declared part, joint or site the same finding must point at. */
    at: string;
  }
}
