import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanHandForm } from "./IAutoMovieHumanHandForm";

/**
 * The shared hand form and callbacks mapping its heel into the forearm's left
 * frame. Runtime construction and admission remain with AutoMovieHumanHandHeel
 * in Human.
 */
export namespace IAutoMovieHumanHandHeel {
  /** A heel's fixed inputs. */
  export interface IInput {
    /** The hand form, shared by every person. */
    form: IAutoMovieHumanHandForm;

    /**
     * The hand's map from the form's axes to the left frame, origin placed on
     * the forearm's wrist.
     */
    map: (q: readonly [number, number, number]) => AutoMovieVector3Tuple;

    /**
     * Prepare the bone tube's cut through the given anchor point in the left
     * frame. The reader takes the section phase and returns millimetres.
     */
    prepareBone: (
      a: number,
      anchor: AutoMovieVector3Tuple,
    ) => (t: number) => AutoMovieVector3Tuple;
  }
}
