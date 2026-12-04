import type { Builder } from "./Builder";

/** Builder operation used to place a mobility aid's tip contact. */
export interface ITipBuilder {
  affordance(contact: Parameters<Builder<"tip">["affordance"]>[0]): void;
}
