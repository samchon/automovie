import type { IAutoMovieModelDeclaration, IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieArchetypeDetail } from "../../../models/core/AutoMovieArchetypeDetail";
import { assertDetailSelection } from "./assertDetailSelection";
import { drawnPoints } from "./drawnPoints";
import { showsPart } from "./showsPart";

/**
 * The outermost points that a purposeful cut leaves of a part, in metres from the middle of the
 * box round its cells along the model's axes.
 *
 * @param half Half sizes of that box.
 */
type Cut = (half: IAutoMovieVector3) => readonly (readonly [x: number, y: number, z: number])[];

/**
 * Check a pair of low and high detail, and that the outline of each drawn part stays near its cells.
 *
 * @param parts The names of the parts that high detail draws, all of them.
 * @param limit The farthest that an extent may move, metres.
 * @param cuts What stands in place of the cells of a part that is cut on purpose, by its name.
 * @returns The drawn vertices of a part in high detail, in the model's frame.
 */
export function assertDetailNear<Id extends string, D extends string>(
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<Id, D>,
  parts: readonly string[],
  limit: number,
  states: readonly IAutoMovieModelReader.IState[] = [],
  cuts: Readonly<Record<string, Cut>> = {},
): (part: string) => readonly IAutoMovieVector3[] {
  const high = create({ detail: "high" });
  const { drawn: published } = assertDetailSelection(create, parts[0]!, states);
  const named = high.drawings!.map(({ part }) => typeof part === "string" ? part : part.path[0]!);
  // A test may describe a row as a whole or require each numbered copy.
  // For the latter, count only copies whose geometry actually changed.
  const names = named.flatMap((name) => {
    if (parts.includes(name)) return [name];
    const copies = [...published].filter((copy) => showsPart(high, name, copy));
    assert.ok(copies.length, name);
    return copies;
  });
  for (const { pairs } of high.mirrors ?? [])
    for (const [source, image] of Object.entries(pairs))
      if (names.includes(source) && published.has(image)) names.push(image);
  assert.deepEqual([...new Set(names)].sort(), [...parts].sort());
  const before = drawnPoints(create({}));
  const after = drawnPoints(high);
  for (const part of parts) {
    const cells = before(part);
    const expected = cuts[part] ? leftBy(cuts[part], cells) : cells;
    const drawn = after(part);
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1])
        for (const z of [-1, 0, 1]) {
          if (!x && !y && !z) continue;
          const length = Math.hypot(x, y, z);
          const reach = (points: readonly IAutoMovieVector3[]): number =>
            points.reduce((most, p) => Math.max(most, (x * p.x + y * p.y + z * p.z) / length), -Infinity);
          const [low, own] = [reach(expected), reach(drawn)];
          assert.ok(Math.abs(own - low) <= limit, `${part} toward ${x}, ${y}, ${z}: ${own} vs ${low}`);
        }
  }
  return after;
}

/** The points of a cut in the model's frame. */
function leftBy(cut: Cut, cells: readonly IAutoMovieVector3[]): readonly IAutoMovieVector3[] {
  const [x, y, z] = (["x", "y", "z"] as const).map((axis) => {
    const [low, high] = cells.reduce<[number, number]>(([least, most], point) =>
      [Math.min(least, point[axis]), Math.max(most, point[axis])], [Infinity, -Infinity]);
    return { middle: (low + high) / 2, half: (high - low) / 2 };
  }) as [Span, Span, Span];
  return cut({ x: x.half, y: y.half, z: z.half }).map(([dx, dy, dz]) =>
    ({ x: x.middle + dx, y: y.middle + dy, z: z.middle + dz }));
}

interface Span {
  readonly middle: number;
  readonly half: number;
}
