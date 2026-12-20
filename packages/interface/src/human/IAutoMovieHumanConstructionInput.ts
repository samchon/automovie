import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieConstructionRealization } from "../construction";
import type { IAutoMovieHumanInput } from "./IAutoMovieHumanInput";
import type { IAutoMovieHumanPreparedSkinJaw } from "./skin/IAutoMovieHumanPreparedSkinJaw";

/** One skin demand. Changing detail leaves joint placement unchanged. */
export interface IAutoMovieHumanConstructionInput extends IAutoMovieCompilerNode {
  readonly type: "skin";
  readonly human: IAutoMovieCompilerUse<IAutoMovieHumanInput>;
  /**
   * Construction chord tolerance in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly chord: number;
  /** Optional per-face chord tolerances in metres. */
  readonly chords?: Readonly<Record<string, number>>;
  /** Omission leaves tessellation to the chord tolerance. */
  readonly grid?: Readonly<Record<string, IAutoMovieHumanConstructionInput.IGrid>>;
  /**
   * Eye and mouth piece chord tolerance in metres.
   *
   * @exclusiveMinimum 0
   */
  readonly piecesChord: number;
  /** Omitted overrides retain the piece tolerance. */
  readonly eyeGrid?: Readonly<Record<string, IAutoMovieConstructionRealization.IFaceGrid>>;
  readonly mouth?: IAutoMovieHumanConstructionInput.IMouth;
  /** Omit when there are no registered jaw observations. */
  readonly jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;
  /** Contact demands the material chart and self-contact regions. */
  readonly detail: "draw" | "coordinates" | "contact";
}

export namespace IAutoMovieHumanConstructionInput {
  /** A window follows its named ports when supplied. */
  export interface IGrid extends IAutoMovieConstructionRealization.IFaceGrid {
    readonly windows?: readonly (IAutoMovieConstructionRealization.IFaceGridWindow & {
      readonly ports?: readonly string[];
    })[];
  }

  /** Mouth overrides apply only to the requested surfaces. */
  export interface IMouth {
    /** Positive chord tolerance in metres. */
    readonly chord: number;
    /** @multipleOf 4 */
    readonly collarColumns?: number;
    /**
     * @exclusiveMinimum 0
     * @multipleOf 1
     */
    readonly collarRows?: number;
    readonly chords?: Readonly<Record<string, number>>;
    readonly grid?: Readonly<Record<string, IAutoMovieConstructionRealization.IFaceGrid>>;
    readonly crownGrid?: IAutoMovieConstructionRealization.IFaceGrid;
    readonly gumGrid?: IAutoMovieConstructionRealization.IFaceGrid;
    readonly tongueGrid?: IAutoMovieConstructionRealization.IFaceGrid;
  }
}
