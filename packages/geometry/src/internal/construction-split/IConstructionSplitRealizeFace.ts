import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/*
 * One child's face as the split admits it: realized after the checkpoint, its
 * facing side uncut.
 */
export interface IConstructionSplitRealizeFace {
  /*
   * The face's index in the body.
   */
  index: number;

  /*
   * The face's chain.
   */
  chain: IAutoMovieLoftChain;

  /*
   * The face's surface.
   */
  surface: IAutoMovieSolidSurface;

  /*
   * The station's sign into the child's kept side.
   */
  into: 1 | -1;

  /*
   * The cycle kind its rail takes.
   */
  kind: "start" | "end";

  /*
   * The surface's station domain, mm.
   */
  domain: [number, number];

  /*
   * The child as a cut reads it, or null when its facing end section has no
   * frame.
   */
  read: IAutoMovieConstructionSplitCompose.IChild | null;
}
