import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertDetailSelection } from "./assertDetailSelection";

/** Require the public builder to replace the named rigid surface, leaving its support in place. */
export function assertFitting(
  make: Parameters<typeof assertDetailSelection>[0],
  part: string,
  published: string = part,
  states: readonly IAutoMovieModelReader.IState[] = [],
): ReturnType<typeof assertDetailSelection> {
  const result = assertDetailSelection(make, published, states);
  assert.ok(result.detailed.some(({ name }) => result.shows(part, name)), part);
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
