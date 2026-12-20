import type {
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { ArchetypeDirection } from "../ArchetypeDirection";

/**
 * Read a named direction on the model at the requested joint coordinates from
 * a prepared model reader's direction query.
 *
 * @param reader Prepared model reader with the `direction` table enabled.
 * @param direction Model axis, site frame axis or directed segment.
 * @param state Joint coordinates; at rest when absent.
 * @returns A unit vector in model space.
 */
export function readArchetypeDirection(
  reader: IAutoMovieModelReader,
  direction: ArchetypeDirection,
  state: IAutoMovieModelReader.IState = {},
): IAutoMovieVector3 {
  return requireArchetypeFixture(
    reader.read({ type: "direction", state, from: direction }),
  ).unit;
}
