import {
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieCanonicalBoundaryPhase64,
  type IAutoMoviePrepareBicubicAtlasBoundary64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { phase as canonicalPhase64 } from "../engineCanonicalBoundary64/phase";
import { clone as clone64 } from "../engineCurveMath64/clone";
import type { IAtlasIdentifiedPoint } from "./IAtlasIdentifiedPoint";
import type { IPrepareBicubicAtlasBoundary64DeclaredItem } from "./IPrepareBicubicAtlasBoundary64DeclaredItem";
import type { PrepareBicubicAtlasBoundary64Use } from "./PrepareBicubicAtlasBoundary64Use";

/**
 * Prepare canonical curves, coefficient identities and edge uses.
 *
 * Every patch side is given a binding. A side without a stated one takes the
 * interval that a side with the same four control ids states, or else the whole
 * of the cubic of its own four control ids.
 */
export function prepareBicubicAtlasBoundary64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  sides: readonly (readonly number[])[],
): IAutoMoviePrepareBicubicAtlasBoundary64.IResult {
  const curves: Map<string, AutoMovieBernsteinPolynomial64> = new Map();
  for (const authority of input.boundaryAuthorities ?? []) {
    if (
      !authority.id.trim() ||
      curves.has(authority.id) ||
      authority.controlIds.length !== 4 ||
      Array.from(
        { length: 4 },
        (_: unknown, k: number): number => authority.controlIds[k]!,
      ).some((id: number): boolean => id < 0 || id >= input.controlsMm.length)
    )
      throw new Error(
        "A canonical cubic requires one name and four valid controls",
      );
    curves.set(
      authority.id,
      authority.controlIds.map(
        (id: number): AutoMovieVector3Tuple => clone64(input.controlsMm[id]!),
      ),
    );
  }
  const explicit: Map<
      string,
      IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
    > = new Map(),
    groups: Map<string, PrepareBicubicAtlasBoundary64Use[]> = new Map(),
    uses: Map<string, PrepareBicubicAtlasBoundary64Use> = new Map();
  for (const patch of input.patches)
    for (let side: number = 0; side < 4; side++) {
      const ids: number[] = sides[side]!.map(
        (slot: number): number => patch.controlIds[slot]!,
      );
      let reverse: boolean = false;
      for (let k: number = 0; k < 4; k++)
        if (ids[k] !== ids[3 - k]) {
          reverse = ids[k]! > ids[3 - k]!;
          break;
        }
      const key: string = (reverse ? [...ids].reverse() : ids).join(","),
        use: PrepareBicubicAtlasBoundary64Use = {
          patch: patch.id,
          side: side as 0 | 1 | 2 | 3,
          ids,
          reverse,
        };
      const group: PrepareBicubicAtlasBoundary64Use[] = groups.get(key) ?? [];
      group.push(use);
      groups.set(key, group);
      uses.set(`${patch.id}:${side}`, use);
    }
  const aliases: Map<string, string> = new Map();
  function root(key: string): string {
    let current: string = key;
    while (aliases.has(current)) current = aliases.get(current)!;
    while (aliases.has(key)) {
      const next: string = aliases.get(key)!;
      aliases.set(key, current);
      key = next;
    }
    return current;
  }
  function unite(a: string, b: string): void {
    a = root(a);
    b = root(b);
    if (a !== b) aliases.set(a < b ? b : a, a < b ? a : b);
  }
  const constraints: IAtlasIdentifiedPoint[] = [];
  for (const binding of input.boundaryBindings ?? []) {
    const key: string = `${binding.patch}:${binding.side}`,
      use: PrepareBicubicAtlasBoundary64Use | undefined = uses.get(key);
    if (
      !use ||
      ![0, 1, 2, 3].includes(binding.side) ||
      !curves.has(binding.authority) ||
      !binding.normalFan.trim() ||
      explicit.has(key)
    )
      throw new Error(
        "A patch side requires one valid oriented canonical binding",
      );
    const first: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
      binding.start,
      binding.end,
      0,
    ),
      last: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
        binding.start,
        binding.end,
        1,
      );
    explicit.set(key, binding);
    const controls: AutoMovieBernsteinPolynomial64 = curves.get(
      binding.authority,
    )!;
    const net: AutoMovieBernsteinPolynomial64 = AutoMovieGeometryBernsteinSubdivision64.restrict(
      controls,
      Math.min(binding.start, binding.end),
      Math.max(binding.start, binding.end),
    );
    if (binding.start > binding.end) net.reverse();
    net[0] = AutoMovieGeometryBernsteinAlgebra64.value(controls, first.value);
    net[3] = AutoMovieGeometryBernsteinAlgebra64.value(controls, last.value);
    unite(
      `control:${use.ids[0]}`,
      `authority:${binding.authority}:${first.key}`,
    );
    unite(
      `control:${use.ids[3]}`,
      `authority:${binding.authority}:${last.key}`,
    );
    for (let k: number = 0; k < 4; k++)
      constraints.push({ id: use.ids[k]!, point: net[k]! });
  }
  const bindings: Map<
      string,
      IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
    > = new Map(),
    ownCurves: Map<string, readonly number[]> = new Map(),
    diagnostics: Map<string, string[]> = new Map();
  for (const [tuple, group] of groups) {
    const declared: IPrepareBicubicAtlasBoundary64DeclaredItem[] =
      group.flatMap(
        (
          use: PrepareBicubicAtlasBoundary64Use,
        ): {
          binding: IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding;
          start: number;
          end: number;
        }[] => {
          const binding:
            | IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
            | undefined = explicit.get(`${use.patch}:${use.side}`);
          return binding
            ? [
                {
                  binding,
                  start: use.reverse ? binding.end : binding.start,
                  end: use.reverse ? binding.start : binding.end,
                },
              ]
            : [];
        },
      );
    declared.sort(
      (a: (typeof declared)[number], b: (typeof declared)[number]): number =>
        a.binding.authority < b.binding.authority
          ? -1
          : a.binding.authority > b.binding.authority
            ? 1
            : a.start - b.start || a.end - b.end,
    );
    const stated: (typeof declared)[number] | undefined = declared[0];
    // A stated curve may already hold the name of a side's own curve.
    let authority: string = stated?.binding.authority ?? tuple;
    if (!stated) {
      while (curves.has(authority)) authority = `~${authority}`;
      const { ids, reverse }: PrepareBicubicAtlasBoundary64Use = group[0]!;
      ownCurves.set(authority, reverse ? [...ids].reverse() : ids);
    }
    const start: number = stated?.start ?? 0,
      end: number = stated?.end ?? 1;
    const distinct: boolean = declared.some(
      (candidate: (typeof declared)[number]): boolean =>
        candidate.binding.authority !== authority ||
        candidate.start !== start ||
        candidate.end !== end,
    );
    for (const use of group) {
      const key: string = `${use.patch}:${use.side}`;
      bindings.set(
        key,
        explicit.get(key) ?? {
          patch: use.patch,
          side: use.side,
          authority,
          start: use.reverse ? end : start,
          end: use.reverse ? start : end,
          normalFan: "",
        },
      );
      if (distinct) {
        const messages: string[] = diagnostics.get(use.patch) ?? [];
        messages.push(
          "canonical-relation-unqualified: shared complete-edge coefficients have different authoritative intervals; consistent fields remain available, but inter-authority polygonal conformity is unverified",
        );
        diagnostics.set(use.patch, messages);
      }
      for (const endpoint of [0, 1]) {
        const phase: IAutoMovieCanonicalBoundaryPhase64 = canonicalPhase64(
          start,
          end,
          use.reverse ? 1 - endpoint : endpoint,
        );
        unite(
          `control:${use.ids[endpoint === 0 ? 0 : 3]}`,
          `authority:${authority}:${phase.key}`,
        );
      }
    }
  }
  const positions: Map<string, AutoMovieVector3Tuple> = new Map(),
    conflicts: Set<string> = new Set();
  for (const constraint of constraints) {
    const key: string = root(`control:${constraint.id}`),
      previous: AutoMovieVector3Tuple | undefined = positions.get(key);
    if (
      previous &&
      constraint.point.some(
        (value: number, axis: number): boolean => value !== previous[axis],
      )
    )
      conflicts.add(key);
    else positions.set(key, constraint.point);
  }
  // A stated curve places the controls that a side's own curve shares with it.
  for (const [authority, ids] of ownCurves)
    curves.set(
      authority,
      ids.map(
        (id: number): AutoMovieVector3Tuple =>
          clone64((positions.get(root(`control:${id}`)) ?? input.controlsMm[id])!),
      ),
    );
  function canonicalPoint(
    authority: string,
    phase: IAutoMovieCanonicalBoundaryPhase64,
  ): AutoMovieVector3Tuple {
    const key: string = root(`authority:${authority}:${phase.key}`),
      previous: AutoMovieVector3Tuple | undefined = positions.get(key);
    if (previous) return previous;
    const point: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
      curves.get(authority)!,
      phase.value,
    );
    positions.set(key, point);
    return point;
  }
  return {
    curves,
    bindings,
    root,
    canonicalPoint,
    positions,
    conflicts,
    diagnostics,
  };
}
