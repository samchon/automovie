import type {
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";

/**
 * The interval some parts cover along a direction, read from a prepared model
 * reader's extent query.
 *
 * @param reader Prepared model reader with the `extent` table enabled.
 * @param parts The parts measured together, or `null` for the whole model.
 * @param along A unit direction in the model frame.
 * @param state Joint coordinates; at rest when absent.
 * @returns The lowest and highest projections, metres.
 */
export function spanArchetypeParts(
  reader: IAutoMovieModelReader,
  parts: readonly string[] | null,
  along: IAutoMovieVector3,
  state: IAutoMovieModelReader.IState = {},
): readonly [number, number] {
  const { min, max } = requireArchetypeFixture(
    reader.read({ type: "extent", state, parts, along }),
  );
  return [min, max];
}
