import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { slab } from "../detail-forms/slab";

/**
 * What the deck shows in high detail. The walking surface and the rails are a flat plate and
 * plain tubes, which show nothing more.
 */
export const DECK_DRESS: readonly IDetailForm.Row[] = [
  // A flat bar on a foot plate, which narrows by its own thickness toward the toprail.
  [/^stanchion-/, bodies(
    block([[-0.5, 0.5], [-0.5, [-0.5, 0.8]], [-0.5, 0.5]], "y", 0.2),
    slab("y", [[[-0.5, 0.4], [0.4, 0.1], 0.2], [0.5, [1, 0.1], 0.2]]),
  )],
];
