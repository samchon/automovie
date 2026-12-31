import type { ILoftFrame } from "../loft-solid/ILoftFrame";
import type { ILoftNode } from "../loft-solid/ILoftNode";

/**
 * Numbers defining the surfaces and their joins, in layout order.
 *
 * The layout already checks the operations, names and chart kinds. Save
 * the authored numbers rather than the sampled solids. Equal coordinates
 * on two independent sketches need not denote a shared skin.
 */
export function* loftNetSource(
  tree: ILoftNode,
  view: ILoftFrame | null,
): Generator<number> {
  const seen: Map<object, number> = new Map();
  function* frame(place: ILoftFrame): Generator<number> {
    yield* place.origin;
    for (const axis of place.axes) yield* axis;
  }
  function* visit(node: ILoftNode): Generator<number> {
    if (node.type !== "part") {
      yield node.radius;
      yield node.detail ?? 0;
      for (const child of node.children) yield* visit(child);
      return;
    }
    yield node.places?.length ?? 0;
    for (const place of node.places ?? []) yield* frame(place);
    const { sketch } = node;
    const prior: number | undefined = seen.get(sketch);
    yield prior ?? seen.size;
    if (prior !== undefined) return;
    seen.set(sketch, seen.size);
    yield sketch.detail;
    yield sketch.rows.length;
    for (const row of sketch.rows) {
      yield row.length;
      for (const point of row) yield* point;
    }
    for (
      const sequence of
      [sketch.start, sketch.end, sketch.places, sketch.corners]
    ) {
      yield sequence?.length ?? -1;
      if (sequence) yield* sequence;
    }
    yield sketch.turns?.length ?? -1;
    for (const { row, points } of sketch.turns ?? []) {
      yield row;
      yield points.length;
      yield* points;
    }
  }
  if (view) yield* frame(view);
  yield* visit(tree);
}
