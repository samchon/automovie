import type { IMotionCallDemand } from "./IMotionCallDemand";
import type { IMotionSelection } from "./IMotionSelection";

/** Cached dependency closures under a single event delivery policy. */
export interface IMotionOrder {
  /** Guard-independent scalar requirements for direct calls. */
  readonly calls?: ReadonlyMap<number, IMotionCallDemand>;

  /** Commands required when no output is selected. */
  readonly effects: IMotionSelection;

  /** Commands required for all declared outputs and their effects. */
  readonly demand: IMotionSelection;

  /** Delayed scalar producers with the same listener policy. */
  arguments?: Map<number, IMotionSelection>;

  /** Effects plus one selected output, prepared on first use. */
  ports?: Map<number, IMotionSelection>;
}
