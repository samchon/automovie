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
 * Groups whose rings changed since the last pass are revisited until no source
 * restriction changes, leaving untouched slabs unexamined on follow-up passes.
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
): IAutoMoviePrepareContourBoundaries64.IResult<G> {
  const interactions: Map<G, IPrepareContourBoundaries64InteractionsEntry> =
    new Map();
  const diagnosticSets: Map<G, Set<string>> = new Map();
  const observations: NonNullable<
    IAutoMovieContourLoft64.IResult["interactionObservations"]
  > = [];
  for (const plan of plans) {
    const beforeSection: R[] = rings[plan.k - 1]!;
    const afterSection: R[] = rings[plan.k]!;
    for (const group of plan.groups) {
      if (group.unsupported !== undefined) continue;
      let invalidReason: string | undefined;
      for (let i: number = 0; i < group.a.length; ++i) {
        const reason: string | undefined = beforeSection[group.a[i]!]!.unsupported;
        if (reason !== undefined) {
          invalidReason = reason;
          break;
        }
      }
      if (invalidReason === undefined) {
        for (let i: number = 0; i < group.b.length; ++i) {
          const reason: string | undefined = afterSection[group.b[i]!]!.unsupported;
          if (reason !== undefined) {
            invalidReason = reason;
            break;
          }
        }
      }
      if (invalidReason !== undefined) group.unsupported = invalidReason;
    }
  }

  // Two slabs share the section between them, and often one selection of its
  // rings. Rings only gain points, so an equal count means unchanged rings.
  const settled: Map<
    string,
    {
      points: number;
      result: IAutoMovieRefineContourInteractions64.IResult;
    }
  > = new Map();
  function examine(
    section: number,
    selection: number[],
  ): IAutoMovieRefineContourInteractions64.IResult {
    const sectionRings: R[] = rings[section]!;
    if (selection.length < 2)
      return refineContourInteractions64(
        sectionRings,
        selection,
        leaf,
        register,
        toleranceMm,
      );
    let points: number = 0;
    for (const index of selection) points += sectionRings[index]!.points.length;
    const key: string = `${section}:${selection.join(",")}`;
    const known: ReturnType<typeof settled.get> = settled.get(key);
    if (known !== undefined && known.points === points)
      return { ...known.result, diagnostics: [...known.result.diagnostics] };
    const result: IAutoMovieRefineContourInteractions64.IResult =
      refineContourInteractions64(
        sectionRings,
        selection,
        leaf,
        register,
        toleranceMm,
      );
    if (result.refinements === 0) settled.set(key, { points, result });
    return result;
  }

  let pass: number = 0;
  function recordRingLengths(): Map<R, number> {
    const lengths: Map<R, number> = new Map();
    for (let s: number = 0; s < rings.length; ++s) {
      const section = rings[s]!;
      for (let i: number = 0; i < section.length; ++i) {
        const ring = section[i]!;
        lengths.set(ring, ring.points.length);
      }
    }
    return lengths;
  }

  function groupTouchesDirty(
    beforeSection: R[],
    afterSection: R[],
    group: G,
    dirty: Set<R>,
  ): boolean {
    for (let i: number = 0; i < group.a.length; ++i)
      if (dirty.has(beforeSection[group.a[i]!]!)) return true;
    for (let i: number = 0; i < group.b.length; ++i)
      if (dirty.has(afterSection[group.b[i]!]!)) return true;
    return false;
  }

  function refine(initialDirty: Set<R> | null): void {
    let dirty: Set<R> | null = initialDirty;
    for (;;) {
      let refining: boolean = false;
      const nextDirty: Set<R> = new Set();
      pass++;
      for (const plan of plans) {
        const beforeSection: R[] = rings[plan.k - 1]!;
        const afterSection: R[] = rings[plan.k]!;
        for (let groupIndex: number = 0; groupIndex < plan.groups.length; ++groupIndex) {
          const group: G = plan.groups[groupIndex]!;
          if (group.unsupported !== undefined) continue;
          if (
            dirty !== null &&
            !groupTouchesDirty(beforeSection, afterSection, group, dirty)
          )
            continue;
          try {
            const before: IAutoMovieRefineContourInteractions64.IResult =
              examine(plan.k - 1, group.a);
            const after: IAutoMovieRefineContourInteractions64.IResult =
              examine(plan.k, group.b);
            if (group.a.length > 1)
              observations.push({
                beforeMm: coordinates[plan.k - 1]!,
                afterMm: coordinates[plan.k]!,
                group: groupIndex,
                pass,
                side: "before",
                ...before,
              });
            if (group.b.length > 1)
              observations.push({
                beforeMm: coordinates[plan.k - 1]!,
                afterMm: coordinates[plan.k]!,
                group: groupIndex,
                pass,
                side: "after",
                ...after,
              });
            let diagSet: Set<string> | undefined = diagnosticSets.get(group);
            if (diagSet === undefined) {
              diagSet = new Set();
              diagnosticSets.set(group, diagSet);
            }
            for (let i: number = 0; i < before.diagnostics.length; ++i)
              diagSet.add(`Interaction pass ${pass}: ${before.diagnostics[i]!}`);
            for (let i: number = 0; i < after.diagnostics.length; ++i)
              diagSet.add(`Interaction pass ${pass}: ${after.diagnostics[i]!}`);
            interactions.set(group, {
              qualified: before.qualified && after.qualified,
              diagnostics: [...diagSet],
            });
            if (before.refinements > 0) {
              refining = true;
              for (let i: number = 0; i < group.a.length; ++i)
                nextDirty.add(beforeSection[group.a[i]!]!);
            }
            if (after.refinements > 0) {
              refining = true;
              for (let i: number = 0; i < group.b.length; ++i)
                nextDirty.add(afterSection[group.b[i]!]!);
            }
          } catch (failure: unknown) {
            interactions.set(group, {
              qualified: false,
              diagnostics: [
                `Source interaction arithmetic unresolved: ${failure instanceof Error ? failure.message : String(failure)}; geometry retained; work observation incomplete`,
              ],
            });
          }
        }
      }
      if (!refining) break;
      dirty = nextDirty;
    }
  }

  refine(null);
  const beforeSlits: Map<R, number> = recordRingLengths();
  for (const plan of plans) {
    const beforeSection: R[] = rings[plan.k - 1]!;
    const afterSection: R[] = rings[plan.k]!;
    for (const group of plan.groups) {
      if (group.unsupported !== undefined) continue;
      try {
        if (group.a.length > 1) prepareSlit(beforeSection, group.a);
        if (group.b.length > 1) prepareSlit(afterSection, group.b);
      } catch (failure: unknown) {
        group.unsupported = `Contour slit preparation unresolved: ${failure instanceof Error ? failure.message : String(failure)}`;
      }
    }
  }
  const changedAfterSlits: Set<R> = new Set();
  for (const [ring, priorLen] of beforeSlits)
    if (ring.points.length !== priorLen) changedAfterSlits.add(ring);
  if (changedAfterSlits.size > 0) refine(changedAfterSlits);
  return { interactions, observations };
}
