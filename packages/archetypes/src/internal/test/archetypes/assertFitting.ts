import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";

import type { AutoMovieArchetypeDetail } from "../../../models/core/AutoMovieArchetypeDetail";
import { assertArchetypeDetail } from "./assertArchetypeDetail";
import { separateModelDrawings } from "./separateModelDrawings";

/** Require the public builder to replace the named rigid surface, leaving its support in place. */
export function assertFitting<Id extends string, Dimension extends string>(
  create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration<Id, Dimension>,
  part: string,
  published: string = part,
  states: readonly IAutoMovieModelReader.IState[] = [],
): ReturnType<typeof assertArchetypeDetail<Id, Dimension>> {
  const plain = create({});
  const low = create({ detail: "low" });
  const high = create({ detail: "high" });
  assert.deepEqual(low, plain);
  assert.equal(separateModelDrawings(low).drawings.length, 0);
  const { drawings, physical } = separateModelDrawings(high);
  assert.deepEqual(physical, plain);
  assert.ok(drawings.some((drawing) => drawing.part === part), part);
  const result = assertArchetypeDetail(low, high, states);
  assert.ok(result.drawn.has(published), published);
  const { base, detailed } = result.extent(published);
  // A fitting must stay on its support in all three directions, even
  // when its new profile touches the support only at the widest section.
  for (let axis = 0; axis < 3; ++axis) {
    assert.ok(detailed[axis]! < detailed[axis + 3]!, part);
    assert.ok(detailed[axis]! < base[axis + 3]! && detailed[axis + 3]! > base[axis]!, part);
  }
  return result;
}
