import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import { capacity as humanFormationCapacity } from "./capacity";
import { prepare as humanFormationPrepare } from "./prepare";

/**
 * A formation checked: every block's count within its layout's capacity, every
 * size positive.
 *
 * @param formation The formation.
 * @returns The same formation.
 * @throws {AutoMovieMotionHumanRefusal} A `parameter` refusal naming the block and the value
 * at fault.
 */
export function create(
  formation: IAutoMovieMotionHumanFormation,
): IAutoMovieMotionHumanFormation {
  if (formation.blocks.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "blocks",
      value: 0,
      reason: "a formation has no block",
      fix: "give the formation at least one block",
    });
  formation.blocks.forEach(
    (block: IAutoMovieMotionHumanFormation.IBlock, b: number): void => {
      const capacity: number = humanFormationCapacity(block.layout);
      if (block.count <= 0 || block.count > capacity)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `blocks[${b}].count`,
          value: block.count,
          feasible: {
            kind: "range",
            minimum: 1,
            maximum: capacity === Infinity ? null : capacity,
            unit: "",
          },
          reason: `block ${b} holds ${block.count} members, which its ${block.layout.kind} layout cannot place`,
          fix: "give the block a whole number of members its layout holds",
        });
    },
  );

  // A path frame that cannot be laid is refused here, as the formation is checked.
  if (formation.frame.kind === "path") humanFormationPrepare(formation);
  return formation;
}
