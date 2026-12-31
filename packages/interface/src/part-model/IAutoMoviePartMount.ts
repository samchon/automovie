import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieGeneratorInputs,
} from "../compiler";
import type { IAutoMovieModelDeclaration } from "../model";
import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";

/** Rigid rest placement on a separately declared carrier. */
export interface IAutoMoviePartMount {
  readonly wearer: IAutoMovieCompilerReference<
    | "part-model"
    | "supplied-model"
    | "model"
    | Exclude<keyof IAutoMovieGeneratorInputs, "garment" | "dressing">
  >;
  readonly target: "joint" | "site";
  /** Carrier joint or site name in the selected namespace. */
  readonly id: string;
  /** Mounted occurrence to target frame, with translation in metres. */
  readonly frame: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  /** Omit to keep the stated frame without settling. */
  readonly clear?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartMount.IClear, string>;
  readonly location?: IAutoMovieCompilerLocation;
}

export namespace IAutoMoviePartMount {
  /**
   * Approach from far along `toward` to first clearance at rest.
   *
   * Keep the stated frame and report a finding if the approach misses.
   */
  export interface IClear {
    /**
     * Carrier solid paths participating in the check.
     *
     * @minItems 1
     */
    readonly parts: readonly string[];
    /** Nonzero outward direction in the target axes. */
    readonly toward: readonly [number, number, number];
    /**
     * Minimum separation in metres.
     *
     * @minimum 0
     */
    readonly gap: number;
  }
}
