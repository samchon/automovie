import type { ILayeredAction } from "./ILayeredAction";
import type { ISided } from "./ISided";

/**
 * An action, or an action stated for each side of one or more rules.
 *
 * @template Instant The instants the phases name.
 */
export type LayeredBySide<Instant extends string> =
  | ILayeredAction<Instant>
  | ISided<LayeredBySide<Instant>>;
