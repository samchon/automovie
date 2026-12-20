import type { IAgent } from "./IAgent";

/**
 * An agent with its index in the stacked state's canonical order.
 */
export interface ISeated {
  agent: IAgent;
  slot: number;
}
