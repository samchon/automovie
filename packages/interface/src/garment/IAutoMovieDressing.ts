import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieHumanConstructionInput } from "../human/IAutoMovieHumanConstructionInput";
import type { IAutoMovieHumanInput } from "../human/IAutoMovieHumanInput";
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
  readonly wearer: IAutoMovieDressingSurface | IAutoMovieCompilerUse<IAutoMovieHumanInput | IAutoMovieHumanConstructionInput | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel>;
  /**
   * Articulation of a registered Human for fitting, by the rig of its skin. A few values
   * open the space needed for a garment without changing skin or cloth
   * thickness. Omit for bind rest. A supplied surface already fixes the stance.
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
