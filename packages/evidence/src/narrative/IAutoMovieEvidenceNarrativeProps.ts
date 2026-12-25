import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import type { AutoMovieEvidenceNarrativeScope } from "./AutoMovieEvidenceNarrativeScope";
import type { IAutoMovieEvidenceProductionConstruction } from "./IAutoMovieEvidenceProductionConstruction";

/** Selects the authored stages and native claims of a narrative route. */
export type IAutoMovieEvidenceNarrativeProps =
  | IAutoMovieEvidenceNarrativeProps.IShort
  | IAutoMovieEvidenceNarrativeProps.ILong;

/** The narrative route variants. */
export namespace IAutoMovieEvidenceNarrativeProps {
  /**
   * Checks the whole short through its brief and screenplay, with screenplay
   * sections covering top-level `docs/instructions/*.md` files.
   */
  export interface IShort extends INarrativeOptions {
    /** Brief and screenplay route. */
    mode: "short";

    /** Selects the complete short, also the default when omitted. */
    scope?: AutoMovieEvidenceNarrativeScope.ICompleteWork;
  }

  /**
   * Checks settings, treatments, scripts and screenplay for a long work, with
   * settings sections covering top-level `docs/instructions/*.md` files.
   */
  export interface ILong extends INarrativeOptions {
    /** Four-layer route with an optional settings outline. */
    mode: "long";

    /** Defaults to the whole work. A pilot names its one first part. */
    scope?: AutoMovieEvidenceNarrativeScope;
  }
}

/*
 * Options both routes share. Scope stays on each route so a short cannot name
 * the long route's first-part pilot.
 */
interface INarrativeOptions {
  /**
   * Unspecified layers are disabled drafts. An omitted outline follows
   * settings.
   */
  construction?: Partial<IAutoMovieEvidenceProductionConstruction>;

  /** Adds native claims after the shared narrative claims. */
  claims?: IEvidenceClaim[];
}
