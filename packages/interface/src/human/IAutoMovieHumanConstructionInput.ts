import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieHumanInput } from "./IAutoMovieHumanInput";

/** One skin demand. Changing detail leaves joint placement unchanged. */
export interface IAutoMovieHumanConstructionInput extends IAutoMovieCompilerNode {
  readonly type: "skin";
  readonly human: IAutoMovieCompilerUse<IAutoMovieHumanInput>;
  /**
   * Eye and mouth piece chord tolerance in metres, independent of the body
   * surface.
   *
   * @exclusiveMinimum 0
   */
  readonly piecesChord: number;
  /** Contact demands the material chart and self-contact regions. */
  readonly detail: "draw" | "coordinates" | "contact";
}
