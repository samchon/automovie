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
   * Greatest error of a point of the drawn skin that is allowed, in metres. A
   * picture asks for the size of its pixel at the nearest distance of the person.
   * Absent, a tenth of a millimetre, which a close view of a face asks for.
   *
   * @exclusiveMinimum 0
   */
  readonly accuracy?: number;
  /** Contact demands the material chart and self-contact regions. */
  readonly detail: "draw" | "coordinates" | "contact";
}
