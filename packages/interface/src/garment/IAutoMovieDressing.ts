import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieGarmentWearer } from "../human";
import type { IAutoMovieHumanConstructionInput } from "../human/IAutoMovieHumanConstructionInput";
import type { IAutoMovieHumanInput } from "../human/IAutoMovieHumanInput";
import type { IAutoMovieModelDeclaration, IAutoMovieSuppliedModel } from "../model";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentStretchSet } from "./IAutoMovieGarmentStretchSet";
import type { IAutoMovieGarmentSupport } from "./IAutoMovieGarmentSupport";

/** An ordered dressing on one wearer. Reuse a cut through distinct layer ids. */
export interface IAutoMovieDressing extends IAutoMovieCompilerNode {
  readonly type: "dressing";
  readonly wearer: IAutoMovieDressing.ISurface | IAutoMovieCompilerUse<IAutoMovieHumanInput | IAutoMovieHumanConstructionInput | IAutoMovieModelDeclaration | IAutoMovieSuppliedModel>;
  /** Innermost first. Empty removes all layers. */
  readonly layers: readonly IAutoMovieDressing.ILayer[];
  /** Regions and permitted standoff on this wearer. Omission requests no coverage judgement. */
  readonly coverage?: IAutoMovieGarmentStretchSet.ICoverage;
}

export namespace IAutoMovieDressing {
  /** Supplied neutral geometry, with no dependency on a model generator. */
  export interface ISurface extends Omit<IAutoMovieGarmentWearer, "accepts"> {
    readonly type: "surface";
    /** Omit to use the whole surface. Empty excludes every vertex. */
    readonly vertices?: readonly number[];
    readonly accepts?: never;
  }

  /** Offset from a named landmark on the selected wearer, in metres. */
  export interface ILandmark {
    readonly type: "section" | "site" | "joint";
    readonly name: string;
    readonly offset?: IAutoMovieVector3;
  }

  /** Support geometry and attachment are resolved against this dressing's wearer. */
  export interface ILayer extends IAutoMovieCompilerNode, Omit<IAutoMovieGarmentSupport, "wearer" | "at"> {
    /** Opaque sRGB colour, if the pattern carries a display material. */
    readonly color?: IAutoMovieGarmentStretchSet.ILayer["color"];
    readonly garment: IAutoMovieCompilerUse<IAutoMovieGarmentDeclaration>;
    /** Cut to this subject once. Omit to use the dressing's own wearer. */
    readonly cutFor?: IAutoMovieDressing["wearer"];
    /** Origin in wearer metres or a wearer-relative landmark with a local offset. */
    readonly at: IAutoMovieVector3 | IAutoMovieDressing.ILandmark;
  }
}
