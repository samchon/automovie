import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanPrehension,
  IAutoMovieMotionPropHold,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ICarrierDrawPull } from "./ICarrierDrawPull";

/**
 * What a draw over a carrier is planned from, as the grounded draw read it.
 */
export interface ICarrierDrawOver {
  /**
   * The action's context, its carrier present.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDrawFromCarrier>;
  /**
   * The drawing hand.
   */
  side: AutoMovieHumanSide;
  /**
   * The drawn object.
   */
  prop: string;
  /**
   * The carrier and its affordances.
   */
  from: IAutoMovieMotionHumanDrawFromCarrier.IFrom;
  /**
   * The draw line, world metres at the entry.
   */
  line: IAutoMovieVector3;
  /**
   * The draw's length, seconds.
   */
  duration: number;
  /**
   * The drawing wrist's transport, world at the entry.
   */
  transport: IAutoMovieMotionHumanPrehension.ITransport;
  /**
   * The drawing elbow's hint, world at the entry.
   */
  bend: IAutoMovieVector3;
  /**
   * The hand's use of the object.
   */
  use: IAutoMovieMotionPropHold["use"];
  /**
   * The other hand's pull, when it pulls.
   */
  pulled: ICarrierDrawPull | null;
  /**
   * The pulling wrist's transport, world at the entry.
   */
  retreat: IAutoMovieMotionHumanPrehension.ITransport | null;
}
