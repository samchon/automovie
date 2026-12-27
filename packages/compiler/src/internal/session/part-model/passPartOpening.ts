import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerParts,
  IAutoMovieCompilerRequest,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import { placedSolids } from "./placedSolids";
import { tellOpenings } from "./tellOpenings";
import { toRelativePartFinding } from "./toRelativePartFinding";

type Passage = readonly (readonly [number, number])[][];

/**
 * Give what an opening of a space leaves free while its controls have the stated values.
 *
 * Every other part of the space rests where it is placed and stands in the way where it reaches
 * into the wall.
 */
export function passPartOpening(
  request: IAutoMovieCompilerRequest,
  queries: IPartModelQueries,
  space: IAutoMoviePartSpace,
  path: readonly string[],
  state: Readonly<Record<string, number>>,
): ReturnType<IAutoMovieCompilerParts["passage"]> {
  return request.run<Passage, IAutoMovieModelReader.Finding, null>(
    {},
    (context) => {
      const { value, warnings, ...told } = queries.space(context, {
        space,
        replaced: [],
      });
      const beside = warnings ? { warnings } : {};
      if (!told.success || value === null)
        return {
          success: false,
          value: null,
          errors: told.success ? [] : told.errors,
          ...beside,
        };
      const key: string = JSON.stringify(path);
      if (!Object.hasOwn(value.openingsByPath, key))
        return {
          success: false,
          value: null,
          errors: [
            toRelativePartFinding(
              tellOpenings(path, value.openings.map((one) => one.path)),
            ),
          ],
          ...beside,
        };
      const passed = AutoMovieGeometryModel.evaluatePartOpeningPassage(
        value.openingsByPath[key]!,
        state,
        value.occurrences.flatMap(({ compiled, worldFrame }) =>
          placedSolids(compiled, worldFrame),
        ),
      );
      return passed.success
        ? { success: true, value: passed.value, ...beside }
        : {
            success: false,
            value: null,
            errors: passed.errors.map(toRelativePartFinding),
            ...beside,
          };
    },
  );
}
