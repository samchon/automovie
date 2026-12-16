import type {
  IAutoMovieContourLoft64,
  IAutoMovieHumanHandConstruction,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import type { IHumanHandTerminals } from "../../../internal/hand/hand-construction/IHumanHandTerminals";
import { humanHandConstructionBuild } from "../../../internal/hand/hand-construction/humanHandConstructionBuild";
import { humanHandConstructionFixedContour } from "../../../internal/hand/hand-construction/humanHandConstructionFixedContour";

/**
 * The hand, composed from its pieces and nothing more: the form shared by
 * every person, the scales and the wrist's circle solved at their sites, every
 * digit on its bones, and the palm's and digits' chains reflected to the side
 * asked for. Each piece lives in its own file; this one only calls them in
 * order and hands their results on.
 *
 * The hand is built once in the left frame and the right side is its
 * reflection (`AutoMovieHumanHandSide`); each side reads its own measures into
 * the same construction.
 */
export namespace AutoMovieHumanHandConstruction {
  /** Restore exactly the declared contour coefficients and event incidence. */
  export function fixedContour(
    value: IAutoMovieHumanHandConstruction.IFixedContourInput,
  ): IAutoMovieContourLoft64 {
    return humanHandConstructionFixedContour(value);
  }

  /**
   * Build one side's hand.
   *
   * The order is the dependency order: the skin targets steer the solve (the
   * knuckle section read on the meshed skin), the solve gives the scales and
   * the joints, the joints give the digits' bones, and the bones give the
   * chains.
   *
   * @param terminals This side's transverse direction and nail measurements
   *   in the left frame. Omitted fields retain the hand form's defaults.
   */
  export function build<A extends IAutoMovieHumanHandWrist>(
    input: Omit<IAutoMovieHumanHandConstruction.IInput<A>, "key">,
    hand: IAutoMovieHumanHandForm | undefined = undefined,
    terminals?: IHumanHandTerminals,
  ): IAutoMovieHumanHandConstruction.IBuilt<A> {
    return humanHandConstructionBuild<A>(input, hand, terminals);
  }
}
