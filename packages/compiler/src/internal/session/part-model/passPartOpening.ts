import type {
  IAutoMovieCompilerParts,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { IPartModelQueries } from "./IPartModelQueries";
import { tellOpenings } from "./tellOpenings";
import { toRelativePartFinding } from "./toRelativePartFinding";

type Passage = readonly (readonly [number, number])[][];
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/**
 * Give what an opening of a space leaves free while its controls have the stated values.
 *
 * Every other part of the space rests where it is placed and stands in the way where it reaches
 * into the wall. Placed space solids and per-opening XY blocker filtering are reused across
 * repeated state queries via session records. When a space reports an unrelated error alongside
 * a usable partial space, an independently resolvable opening retains its uncertified passage
 * polygons beside the located findings while still returning `success: false`.
 */
export function passPartOpening(
  request: IAutoMovieCompilerRequest,
  queries: IPartModelQueries,
  space: IAutoMoviePartSpace,
  path: readonly string[],
  state: Readonly<Record<string, number>>,
): ReturnType<IAutoMovieCompilerParts["passage"]> {
  return request.run<Passage, IAutoMovieModelReader.Finding, Passage | null>(
    {},
    (context) => {
      const { value, warnings, ...told } = queries.space(context, {
        space,
        replaced: [],
      });
      const errors: Finding[] = told.success ? [] : [...told.errors];
      const allWarnings: Finding[] = warnings ? [...warnings] : [];
      const beside = (): { readonly warnings?: readonly Finding[] } =>
        allWarnings.length > 0 ? { warnings: allWarnings } : {};
      if (value === null)
        return { success: false, value: null, errors, ...beside() };
      const key: string = JSON.stringify(path);
      if (!Object.hasOwn(value.openingsByPath, key)) {
        errors.push(
          toRelativePartFinding(
            tellOpenings(path, value.openings.map((one) => one.path)),
          ),
        );
        return { success: false, value: null, errors, ...beside() };
      }
      const blockers = queries.openingBlockers(context, { compiled: value, path });
      if (blockers.warnings) allWarnings.push(...blockers.warnings);
      if (!blockers.success) errors.push(...blockers.errors);
      if (blockers.value === null)
        return { success: false, value: null, errors, ...beside() };
      const passed = queries.preparePassage(
        context,
        value.openingsByPath[key]!,
        blockers.value,
      )(state);
      if (passed.warnings)
        allWarnings.push(...passed.warnings.map(toRelativePartFinding));
      if (!passed.success)
        errors.push(...passed.errors.map(toRelativePartFinding));
      const polygons: Passage | null = passed.value ?? null;
      if (errors.length === 0 && polygons !== null)
        return { success: true, value: polygons, ...beside() };
      return {
        success: false,
        value: blockers.success && passed.success ? polygons : null,
        errors,
        ...beside(),
      };
    },
  );
}
