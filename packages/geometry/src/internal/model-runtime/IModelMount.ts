import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerSelection,
  IAutoMovieModelDeclaration,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IModelMount {
  /** Where the wearer carries the model. Absent where that could not be read, which has its own finding. */
  readonly frame?: IAutoMovieTransform;
  /** What it moves away from until it keeps a gap. Absent, it stands at `frame`. */
  readonly clear?: IModelMount.IClear;
  readonly measured: IAutoMovieCompilerModelProvider.ICarrier["measured"];
}

export namespace IModelMount {
  export interface IPlan extends Omit<
    IAutoMovieModelDeclaration.IAttachment,
    "wearer"
  > {
    readonly wearer: IAutoMovieCompilerSelection<IAutoMovieModelDeclaration.IAttachment["wearer"]["target"]>;
    readonly names: readonly string[];
  }

  /** The solids of the wearer and the way out of them, all in the wearer's model frame at rest. */
  export interface IClear {
    readonly toward: IAutoMovieVector3;
    /** Metres. */
    readonly gap: number;
    readonly solids: readonly { readonly part: string; readonly shape: IAutoMoviePhysicalShape }[];
  }
}
