import type {
  IAutoMovieDependencyPlan,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";

import type { IMotionOrder } from "./IMotionOrder";
import type { IMotionSignature } from "./IMotionSignature";
import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";

/** One scoped definition. The caller selects the output or effects-only order. */
export interface IMotionBlock extends IMotionOrder {
  readonly definition: IAutoMovieMotionDefinition;
  /** Retained only for multi-slot definitions with runtime port or argument demand. */
  readonly graph?: IAutoMovieDependencyPlan;
  readonly signatures: readonly IMotionSignature[];
  /** Repeated pure arithmetic or scalar calls scoped to one activation. */
  readonly groups?: readonly (number | undefined)[];
  readonly requested: ReadonlySet<number>;
  /** Movement and track results with an internal frame consumer. */
  readonly frameInputs?: ReadonlySet<number>;
  /** A live body result can be returned once but cannot become the next fixed input. */
  readonly singlePass?: ReadonlySet<number>;
  /** Admitted composition bodies by command slot. */
  readonly humans: ReadonlyMap<number, IHumanCompositionPlan<string, string>>;
  /** Present only if a subscription can introduce more demand. */
  readonly observed?: IMotionOrder;
}
