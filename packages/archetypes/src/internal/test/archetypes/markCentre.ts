import type { IAutoMovieModelReader, IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../seeded-parameters/requireArchetypeFixture";

/**
 * The middle of a painted marking on the model at rest, from its own triangles;
 * a marking has no collider to measure.
 *
 * @param reader A reader prepared with the `mesh` table.
 * @param part The marking's part id.
 */
export function markCentre(
  reader: IAutoMovieModelReader,
  part: string,
): IAutoMovieVector3 {
  const { mesh } = requireArchetypeFixture(
    reader.read({ type: "mesh", part, state: {} }),
  );
  const middle = (axis: 0 | 1 | 2): number => {
    let low = Infinity;
    let high = -Infinity;
    for (let index = axis; index < mesh.positions.length; index += 3) {
      low = Math.min(low, mesh.positions[index]!);
      high = Math.max(high, mesh.positions[index]!);
    }
    return (low + high) / 2;
  };
  return { x: middle(0), y: middle(1), z: middle(2) };
}
