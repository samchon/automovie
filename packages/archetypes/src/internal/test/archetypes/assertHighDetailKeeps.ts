import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { openPartFixture } from "./openPartFixture";
import { tallyPartColors } from "./tallyPartColors";

/**
 * Draw each part plain and in high detail: its weight and places are the same, it is drawn as
 * large to within 3 percent of its size, and every plain piece states its color.
 */
export function assertHighDetailKeeps(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
): void {
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      Object.entries(parts).flatMap(([name, part]) => [
        [name, A.use(part)],
        [`${name}/high`, A.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    for (const [name, part] of Object.entries(parts)) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      for (const port of Object.keys(part.ports ?? {}))
        assert.deepEqual(
          fixture.port(`${name}/high`, port),
          fixture.port(name, port),
          `${name} ${port}`,
        );
      const [plain, drawn] = [fixture.extent(name), fixture.extent(`${name}/high`)];
      for (const axis of ["x", "y", "z"] as const)
        for (const end of ["min", "max"] as const) {
          const missed: number = Math.abs(drawn[end][axis] - plain[end][axis]);
          assert.ok(
            missed <= 0.03 * (plain.max[axis] - plain.min[axis]),
            `${name} is drawn ${missed} m off at its ${end} ${axis}`,
          );
        }
      assert.equal(tallyPartColors(fixture, name).none, undefined, `${name} has a grey piece`);
    }
  } finally {
    fixture.close();
  }
}
