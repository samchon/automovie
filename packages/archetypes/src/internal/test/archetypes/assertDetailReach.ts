import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieArchetypeDetail } from "../../../models/core/AutoMovieArchetypeDetail";
import { assertDetailSelection } from "./assertDetailSelection";

/**
 * Check a pair of low and high detail, and that a drawn part reaches as far along the model's
 * axes as its cells.
 *
 * @param limit The farthest that a side of the part may move, metres.
 */
export function assertDetailReach<Id extends string, D extends string>(
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<Id, D>,
  part: string,
  limit: number,
): void {
  const { base, detailed } = assertDetailSelection(create, part, []).extent(part);
  for (const [side, low] of base.entries())
    assert.ok(Math.abs(detailed[side]! - low) <= limit, `${part} side ${side}: ${detailed[side]} vs ${low}`);
}
