import type { IAutoMovieModelDeclaration, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieArchetypeDetail } from "../../../models/core/AutoMovieArchetypeDetail";
import { assertDetailSelection } from "./assertDetailSelection";
import { drawnPoints } from "./drawnPoints";

/**
 * Check a pair of low and high detail, and that the outline of each drawn part stays near its cells.
 *
 * @param parts The names of the parts that high detail draws, all of them.
 * @param limit The farthest that an extent may move, metres.
 * @returns The drawn vertices of a part in high detail, in the model's frame.
 */
export function assertDetailNear<Id extends string, D extends string>(
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<Id, D>,
  parts: readonly string[],
  limit: number,
  states: readonly IAutoMovieModelReader.IState[] = [],
): (part: string) => readonly IAutoMovieVector3[] {
  const high = create({ detail: "high" });
  assertDetailSelection(create, parts[0]!, states);
  const named = high.drawings!.map(({ part }) => typeof part === "string" ? part : part.path[0]!);
  assert.deepEqual([...new Set(named)].sort(), [...parts].sort());
  const before = drawnPoints(create({}));
  const after = drawnPoints(high);
  for (const part of parts)
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1])
        for (const z of [-1, 0, 1]) {
          if (!x && !y && !z) continue;
          const length = Math.hypot(x, y, z);
          const reach = (points: readonly IAutoMovieVector3[]): number =>
            points.reduce((most, p) => Math.max(most, (x * p.x + y * p.y + z * p.z) / length), -Infinity);
          const [low, own] = [reach(before(part)), reach(after(part))];
          assert.ok(Math.abs(own - low) <= limit, `${part} toward ${x}, ${y}, ${z}: ${own} vs ${low}`);
        }
  return after;
}
