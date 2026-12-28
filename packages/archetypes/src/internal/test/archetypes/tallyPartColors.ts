import type { IPartFixture } from "./IPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/** Id of any but the first of the convex cells that one declared piece is drawn from. */
const LATER_CELL: RegExp = /",[1-9]\d*\]$/;

/**
 * How many declared pieces of a part are drawn in each color, by its `#rrggbb`.
 *
 * A piece whose drawing states no color counts as `none`.
 */
export function tallyPartColors(
  fixture: IPartFixture,
  id: string,
): Readonly<Record<string, number>> {
  const scene = requireArchetypeFixture(
    fixture.compiler.model.product(
      { type: "reference", target: "part-model", id },
      { type: "scene" },
    ),
  );
  const colors: ReadonlyMap<string, string | null> = new Map(
    scene.materials.map((material) => [material.id, material.baseColor.hex]),
  );
  const tally: Record<string, number> = {};
  for (const { id: cell, material } of scene.parts) {
    if (LATER_CELL.test(cell)) continue;
    const color: string = (material === null ? null : colors.get(material)) ?? "none";
    tally[color] = (tally[color] ?? 0) + 1;
  }
  return tally;
}
