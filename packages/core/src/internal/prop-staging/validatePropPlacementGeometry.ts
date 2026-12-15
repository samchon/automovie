import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropBox,
  type IAutoMoviePassageBlockage,
  type IAutoMovieValidatePropPlacementGeometry,
} from "@automovie/interface";

import { AutoMovieCoreProp } from "../../film/composition/AutoMovieCoreProp";
import type { IStagedProp } from "./IStagedProp";
import { createPropPassageBlocker } from "./createPropPassageBlocker";
import { judgedEnvironment } from "./judgedEnvironment";
import { soundBox } from "./soundBox";
import { validateClearances } from "./validateClearances";
import { validateOccupancy } from "./validateOccupancy";
import { validateOverlaps } from "./validateOverlaps";
import { validateSupports } from "./validateSupports";

/**
 * Judge every volume the sound part of a prop registry claims: keep-out
 * clearances, pairwise occupancy, support contact, space containment, opening
 * fit and passage intrusion.
 *
 * "Sound" is deliberately narrow: a prop is measured only when it forged,
 * when its node is declared once, when exactly one staged piece places it,
 * and when any footprint it declares is a real volume. Measuring an
 * ambiguous, unforged or degenerate prop would report a second failure caused
 * by the first, and the author would correct the wrong line. Sound props
 * without a `placement` are still measured as occupants others must clear and
 * as hosts others rest on, but claim nothing themselves.
 *
 * Pairwise overlap is checked only when both staged props declare
 * `placement`, and is refused unless one declares contact through a prop
 * affordance. A prop is judged against the environment it occupies, or, when
 * it names no space, the one building all its building relations cite;
 * relations spanning two buildings name no single place and are not measured.
 * An opening is fitted through the rest-pose world box of the element filling
 * it, and a passage the prop fills is not reported as one it blocks.
 * Violations go to `out` in prop declaration order within each check.
 */
export function validatePropPlacementGeometry(
  props: IAutoMovieValidatePropPlacementGeometry.IProps,
): void {
  const staged: IStagedProp[] = [];
  for (const entry of props.entries) {
    if (!entry.forged || !entry.unique || entry.piece === undefined) continue;
    const footprint: IAutoMoviePropBox | null =
      entry.prop.placement?.footprint ?? null;
    if (footprint !== null && !soundBox(footprint)) continue;
    staged.push({
      prop: entry.prop,
      index: entry.index,
      piece: entry.piece,
      located: entry.located,
      occupancy: AutoMovieCoreProp.propOccupancyBounds({
        prop: entry.prop,
        piece: entry.piece,
      }),
    });
  }
  validateClearances(staged, props.out);
  validateOverlaps(staged, props.out);
  validateSupports(staged, props.environments, props.out);
  const passageQueries: Map<
    IAutoMovieBuiltEnvironment,
    (bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[]
  > = new Map();
  for (const entry of staged) {
    if (entry.prop.placement === undefined) continue;
    const environment: IAutoMovieBuiltEnvironment | null = judgedEnvironment(
      entry,
      entry.prop.placement.relations,
      props.environments,
    );
    if (environment !== null) {
      let blocked:
        | ((bounds: IAutoMoviePropBox) => IAutoMoviePassageBlockage[])
        | undefined = passageQueries.get(environment);
      if (blocked === undefined) {
        blocked = createPropPassageBlocker(environment);
        passageQueries.set(environment, blocked);
      }
      validateOccupancy(entry, environment, props.out, blocked);
    }
  }
}
