import type { IAutoMovieCompilerNode, IAutoMovieCompilerUse } from "../compiler";
import type { IAutoMovieConstructionRealization } from "../construction";
import type { IAutoMovieHumanInput } from "./IAutoMovieHumanInput";

/** One skin demand. Changing detail leaves joint placement unchanged. */
export interface IAutoMovieHumanConstructionInput extends IAutoMovieCompilerNode {
  readonly type: "skin";
  readonly human: IAutoMovieCompilerUse<IAutoMovieHumanInput>;
  /**
   * Body tessellation chord tolerance in metres. Required for the default
   * conic construction. Omit it for a cage, whose ports and rings determine
   * its subdivision layout.
   *
   * @exclusiveMinimum 0
   */
  readonly chord?: number;
  /** Per-face chord tolerances in metres for conic surfaces only. */
  readonly chords?: Readonly<Record<string, number>>;
  /** Optional conic display grids. Otherwise the chord tolerance controls sampling. */
  readonly grid?: Readonly<Record<string, IAutoMovieHumanConstructionInput.IGrid>>;
  /**
   * Eye and mouth piece chord tolerance in metres, independent of the body
   * construction. Required for both conic and cage requests.
   *
   * @exclusiveMinimum 0
   */
  readonly piecesChord: number;
  /** Omitted overrides retain the piece tolerance. */
  readonly eyeGrid?: Readonly<Record<string, IAutoMovieConstructionRealization.IFaceGrid>>;
  readonly mouth?: IAutoMovieHumanConstructionInput.IMouth;
  /**
   * Defaults to conic. A cage rejects body chord and grid controls. Its
   * subdivision layout makes no promise about a maximum surface chord error.
   * Unsupported cage regions refuse.
   */
  readonly construction?: "conic" | "cage";
  /** Contact demands the material chart and self-contact regions. */
  readonly detail: "draw" | "coordinates" | "contact";
}

export namespace IAutoMovieHumanConstructionInput {
  /** A window follows its named ports when supplied. */
  export interface IGrid extends IAutoMovieConstructionRealization.IFaceGrid {
    readonly windows?: readonly IAutoMovieHumanConstructionInput.IWindow[];
  }

  export interface IWindow extends IAutoMovieConstructionRealization.IFaceGridWindow {
    readonly ports?: readonly string[];
  }

  /** Mouth overrides apply only to the requested surfaces. */
  export interface IMouth {
    /**
     * Chord tolerance in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly chord: number;
    /**
     * Columns around the collar.
     *
     * @multipleOf 4
     */
    readonly collarColumns?: number;
    /**
     * Rows along the collar.
     *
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
