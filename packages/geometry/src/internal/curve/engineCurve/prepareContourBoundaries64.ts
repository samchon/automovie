import {
  type AutoMovieVector3Tuple,
  type IAutoMovieContourLoft64,
} from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type {
  IAutoMoviePrepareContourBoundaries64,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64";
import type {
  IAutoMoviePrepareContourBoundaries64Group,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64Group";
import type {
  IAutoMoviePrepareContourBoundaries64Ring,
} from "../../../geometry/curve/IAutoMoviePrepareContourBoundaries64Ring";
import type {
  IAutoMovieRefineContourInteractions64,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64";
import type { IPrepareContourBoundaries64InteractionsEntry } from "./IPrepareContourBoundaries64InteractionsEntry";
import { refineContourInteractions64 } from "./refineContourInteractions64";

/**
 * Refine shared boundaries to one state before freezing any slit.
 *
 * Groups are revisited until no source restriction changes.
 */
export function prepareContourBoundaries64<
  R extends IAutoMoviePrepareContourBoundaries64Ring,
  G extends IAutoMoviePrepareContourBoundaries64Group,
>(
  plans: IAutoMoviePrepareContourBoundaries64.IPlans<G>,
  rings: R[][],
  coordinates: readonly number[],
  leaf: (
    point: AutoMovieVector3Tuple,
  ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
  register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
  prepareSlit: (rings: R[], selection: number[]) => void,
  toleranceMm: number,
  observeWork: boolean,
): IAutoMoviePrepareContourBoundaries64.IResult<G> {
  const interactions: Map<G, IPrepareContourBoundaries64InteractionsEntry> =
    new Map();
  const observations: NonNullable<
    IAutoMovieContourLoft64.IResult["interactionObservations"]
  > = [];
  for (const plan of plans)
    for (const group of plan.groups) {
      const invalid: R | undefined = [
        ...group.a.map((i: number): R => rings[plan.k - 1][i]),
        ...group.b.map((i: number): R => rings[plan.k][i]),
      ].find((ring: R): boolean => ring.unsupported !== undefined);
      if (invalid !== undefined && group.unsupported === undefined)
        group.unsupported = invalid.unsupported;
    }
  let pass: number = 0;
  function refine(): void {
    let refining: boolean;
    do {
      refining = false;
      pass++;
      for (const plan of plans)
        for (const [groupIndex, group] of plan.groups.entries()) {
          if (group.unsupported !== undefined) continue;
          try {
            const before: IAutoMovieRefineContourInteractions64.IResult =
              refineContourInteractions64(
                rings[plan.k - 1],
                group.a,
                leaf,
                register,
                toleranceMm,
                observeWork,
              );
            const after: IAutoMovieRefineContourInteractions64.IResult =
              refineContourInteractions64(
                rings[plan.k],
                group.b,
                leaf,
                register,
                toleranceMm,
                observeWork,
              );
            if (group.a.length > 1)
              observations.push({
                beforeMm: coordinates[plan.k - 1],
                afterMm: coordinates[plan.k],
                group: groupIndex,
                pass,
                side: "before",
                ...before,
              });
            if (group.b.length > 1)
              observations.push({
                beforeMm: coordinates[plan.k - 1],
                afterMm: coordinates[plan.k],
                group: groupIndex,
                pass,
                side: "after",
                ...after,
              });
            interactions.set(group, {
              qualified: before.qualified && after.qualified,
              diagnostics: [
                ...new Set([
                  ...(interactions.get(group)?.diagnostics ?? []),
                  ...[...before.diagnostics, ...after.diagnostics].map(
                    (message: string): string =>
                      `Interaction pass ${pass}: ${message}`,
                  ),
                ]),
              ],
            });
            refining ||= before.refinements + after.refinements > 0;
          } catch (failure: unknown) {
            interactions.set(group, {
              qualified: false,
              diagnostics: [
                `Source interaction arithmetic unresolved: ${failure instanceof Error ? failure.message : String(failure)}; geometry retained; work observation incomplete`,
              ],
            });
          }
        }
    } while (refining);
  }
  refine();
  function knotCount(): number {
    return rings.reduce(
      (total: number, section: R[]): number =>
        total +
        section.reduce(
          (count: number, ring: R): number => count + ring.points.length,
          0,
        ),
      0,
    );
  }
  const beforeSlits: number = knotCount();
  for (const plan of plans)
    for (const group of plan.groups) {
      if (group.unsupported !== undefined) continue;
      try {
        if (group.a.length > 1) prepareSlit(rings[plan.k - 1], group.a);
        if (group.b.length > 1) prepareSlit(rings[plan.k], group.b);
      } catch (failure: unknown) {
        group.unsupported =
          `Contour slit preparation unresolved: ${failure instanceof Error ? failure.message : String(failure)}`;
      }
    }
  if (knotCount() !== beforeSlits) refine();
  return { interactions, observations };
}
