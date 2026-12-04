import type { Builder } from "./Builder";

export interface ITipBuilder {
  affordance(contact: Parameters<Builder<"tip">["affordance"]>[0]): void;
}
