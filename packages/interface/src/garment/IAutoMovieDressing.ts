import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
  IAutoMovieGeneratorInputs,
} from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSuppliedModel,
} from "../model";
import type { IAutoMovieRigPose } from "../rig/IAutoMovieRigPose";
import type { IAutoMovieDressingSurface } from "./IAutoMovieDressingSurface";
import type { IAutoMovieGarmentCoverage } from "./IAutoMovieGarmentCoverage";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/**
 * An ordered dressing on one wearer. Reuse a cut through distinct layer ids.
 */
export interface IAutoMovieDressing extends IAutoMovieCompilerNode {
  readonly type: "dressing";
  /**
   * A stated surface, or a body whose product `wearer` gives one. Every generator may give it
   * of its bodies.
   */
  readonly wearer:
    | IAutoMovieDressingSurface
    | IAutoMovieCompilerUse<
        | IAutoMovieGeneratorInputs[Exclude<keyof IAutoMovieGeneratorInputs, "garment" | "dressing">]
        | IAutoMovieModelDeclaration
        | IAutoMovieSuppliedModel
      >;
  /**
   * Articulation of the wearer for fitting, by the rig of its skin. A few values
   * open the space needed for a garment without changing skin or cloth
   * thickness. Omit for bind rest. Only a person and a skin take one: a stated surface, and
   * that of any other body, are dressed as they stand, and a warning tells it.
   */
  readonly stance?: readonly IAutoMovieRigPose.IValue[];
  /** Innermost first. Empty removes all layers. */
  readonly layers: readonly IAutoMovieDressing.ILayer[];
  /** Regions and permitted standoff on this wearer. Omission requests no coverage judgement. */
  readonly coverage?: IAutoMovieGarmentCoverage;
}

export namespace IAutoMovieDressing {
  /** Offset from a named landmark on the selected wearer, in metres. */
  export interface ILandmark {
    readonly type: "section" | "site" | "joint";
    readonly name: string;
    readonly offset?: IAutoMovieVector3;
  }

  /** Support geometry and attachment are resolved against this dressing's wearer. */
  export interface ILayer
    extends
      IAutoMovieCompilerNode,
      Omit<IAutoMovieGarmentSupport, "wearer" | "at"> {
    /** Opaque sRGB colour, such as `#124155`, if the pattern carries a display material. */
    readonly color?: string;
    readonly garment: IAutoMovieCompilerUse<IAutoMovieGarmentDeclaration>;
    /** Cut to this subject once. Omit to use the dressing's own wearer. */
    readonly cutFor?: IAutoMovieDressing["wearer"];
    /** Origin in wearer metres or a wearer-relative landmark with a local offset. */
    readonly at: IAutoMovieVector3 | IAutoMovieDressing.ILandmark;
  }
}
