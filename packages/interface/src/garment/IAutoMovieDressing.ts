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
import type { IAutoMoviePartModel } from "../part-model";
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
        | IAutoMoviePartModel
        | IAutoMovieSuppliedModel
      >;
  /**
   * Articulation of the wearer for fitting, by the rig of its skin. A few values
   * open the space needed for a garment without changing skin or cloth
   * thickness. Omit for bind rest. A carrier with a skin rig uses these
   * coordinates. Report an unavailable rig and keep the supplied surface
   * in its stated pose.
   */
  readonly stance?: readonly IAutoMovieRigPose.IValue[];
  /**
   * Largest metres by which the skin that bears cloth may leave the drawn one, both where a sewn
   * garment settles and in the product `wearerSkin`, for cloth on a moving wearer. That skin has
   * fewer vertices, and a garment settles this distance outside its clearance, so a smaller value
   * lets it lie closer and takes longer. At 0 it keeps the shape that is drawn. Absent: 0.0005,
   * which is less than the thickness of most cloth. A value below 0 or without end is told and
   * read as absent.
   *
   * @minimum 0
   */
  readonly deviation?: number;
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
    /**
     * Replace the resolved garment's opening supports for this layer alone.
     * Omit to inherit the supports. An empty list removes them all.
     */
    readonly holds?: IAutoMovieGarmentDeclaration["holds"];
    /**
     * Replace the resolved garment's passage checks for this layer alone.
     * Fit uses this layer's closure state and the named layers beneath it.
     * Omit to inherit the checks. An empty list removes them all.
     */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
    /**
     * Initial frames by exact piece id for this occurrence of the cut.
     * Each entry replaces the whole piece placement. Unlisted pieces retain
     * their placements. An unknown id is reported and the other entries apply.
     */
    readonly placements?: Readonly<Record<string, IAutoMovieGarmentDeclaration.IPlacement>>;
    /** Cut to this subject once. Omit to use the dressing's own wearer. */
    readonly cutFor?: IAutoMovieDressing["wearer"];
    /** Origin in wearer metres or a wearer-relative landmark with a local offset. */
    readonly at: IAutoMovieVector3 | IAutoMovieDressing.ILandmark;
  }
}
