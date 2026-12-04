import type { Builder } from "./Builder";

export interface IDishGripBuilder {
  affordance(contact: Parameters<Builder<"body">["affordance"]>[0]): void;
}
