import type {
  IAutoMoviePropClearanceBounds,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";
import { IAutoMovieClearanceBox } from "@automovie/interface";
import { AutoMovieEngineProp } from "../AutoMovieEngineProp";
import type { IStagedProp } from "./IStagedProp";
import { soundBox } from "./soundBox";

/*
 * Refuse every declared keep-out volume another staged prop's occupancy enters.
 */
export function validateClearances(
  staged: readonly IStagedProp[],
  out: IAutoMovieViolationAppendSink,
): void {
  for (const entry of staged) {
    const declared: readonly IAutoMovieClearanceBox[] | undefined =
      entry.prop.placement?.clearance;
    if (declared === undefined) continue;
    AutoMovieEngineProp.propClearanceBounds({ prop: entry.prop, piece: entry.piece }).forEach(
      (clearance: IAutoMoviePropClearanceBounds, index: number): void => {
        if (!soundBox(declared[index]!)) return;
        for (const candidate of staged)
          if (
            candidate.index !== entry.index &&
            AutoMovieEngineProp.propBoundsOverlap(clearance, candidate.occupancy)
          )
            out.push(
              "range",
              `$input.props[${entry.index}].placement.clearance[${index}]`,
              `clearance "${clearance.id}" intersects staged prop "${candidate.prop.node}"`,
              candidate.prop.node,
            );
      },
    );
  }
}
