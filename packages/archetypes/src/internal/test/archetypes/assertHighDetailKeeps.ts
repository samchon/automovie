import type { IAutoMovieModel, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { assertDrawnExtent } from "./assertDrawnExtent";
import { openPartFixture } from "./openPartFixture";
import { tallyPartColors } from "./tallyPartColors";

/**
 * Draw each part plain and in high detail: its weight and places are the same, it is drawn as
 * large to within 3 percent of its size, and every plain piece states its color.
 */
export function assertHighDetailKeeps(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  inspect?: (fixture: IPartFixture, name: string, appearance: IAutoMovieModel) => void,
): void {
  const entries = Object.entries(parts);
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      entries.flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    for (const [name, part] of entries) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      for (const port of Object.keys(part.ports ?? {}))
        assert.deepEqual(
          fixture.port(`${name}/high`, port),
          fixture.port(name, port),
          `${name} ${port}`,
        );
      const { appearance } = assertDrawnExtent(fixture, name, `${name}/high`);
      assert.equal(tallyPartColors(fixture, name).none, undefined, `${name} has a grey piece`);
      inspect?.(fixture, name, appearance);
    }
  } finally {
    fixture.close();
  }
}
