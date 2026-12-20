import type {
  IAutoMovieMesh,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";

/**
 * The triangles a rigid part is drawn with in model space, read from a prepared
 * model reader's mesh query.
 *
 * @param reader Prepared model reader with the `mesh` table enabled.
 * @param part Qualified part id.
 * @param state Joint coordinates; at rest when absent.
 * @returns The realized mesh in model metres.
 */
export function meshArchetypePart(
  reader: IAutoMovieModelReader,
  part: string,
  state: IAutoMovieModelReader.IState = {},
): IAutoMovieMesh {
  return requireArchetypeFixture(
    reader.read({ type: "mesh", state, part }),
  ).mesh;
}
