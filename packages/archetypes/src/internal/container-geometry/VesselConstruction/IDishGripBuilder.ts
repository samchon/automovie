import type { Builder } from "./Builder";

/** Builder operation used to place an authored dish grip. */
export interface IDishGripBuilder {
  affordance(contact: Parameters<Builder<"body">["affordance"]>[0]): void;
}
