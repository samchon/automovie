import {
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
  type IAutoMovieBicubicAtlasTessellation64,
  type IAutoMovieCanonicalBoundaryPhase64,
  type IAutoMoviePrepareBicubicAtlasBoundary64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinAlgebra64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinAlgebra64";
import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import { phase } from "../engineCanonicalBoundary64/phase";
import { clone } from "../engineCurveMath64/clone";
import type { IAtlasIdentifiedPoint } from "./IAtlasIdentifiedPoint";
import type { IPrepareBicubicAtlasBoundary64DeclaredItem } from "./IPrepareBicubicAtlasBoundary64DeclaredItem";
import type { PrepareBicubicAtlasBoundary64Use } from "./PrepareBicubicAtlasBoundary64Use";

/**
 * Prepare canonical curves, coefficient identities and edge uses.
 *
 * Every patch side is given a binding. A side without a stated one takes the
 * interval that a side with the same four control ids states, or else the whole
 * of the cubic of its own four control ids.
 *
 * @param nets Receives each stated side's four controls in its own direction,
 *   under `patch:side`.
 */
export function prepareBicubicAtlasBoundary64(
  input: IAutoMovieBicubicAtlasTessellation64.IInput,
  sides: readonly (readonly number[])[],
  nets?: Map<string, AutoMovieBernsteinPolynomial64>,
): IAutoMoviePrepareBicubicAtlasBoundary64.IResult {
  const curves: Map<string, AutoMovieBernsteinPolynomial64> = new Map();
  const controlCount: number = input.controlsMm.length;
  for (const authority of input.boundaryAuthorities ?? []) {
    const cids = authority.controlIds;
    if (
      !authority.id.trim() ||
      curves.has(authority.id) ||
      cids.length !== 4
    )
      throw new Error(
        "A canonical cubic requires one name and four valid controls",
      );
    const pts: AutoMovieBernsteinPolynomial64 = new Array(4);
    for (let k: number = 0; k < 4; ++k) {
      const id: number = cids[k]!;
      if (id < 0 || id >= controlCount)
        throw new Error(
          "A canonical cubic requires one name and four valid controls",
        );
      pts[k] = clone(input.controlsMm[id]!);
    }
    curves.set(authority.id, pts);
  }
  const explicit: Map<
      string,
      IAutoMovieBicubicAtlasTessellation64.IBoundaryBinding
    > = new Map(),
    groups: Map<string, PrepareBicubicAtlasBoundary64Use[]> = new Map(),
    uses: Map<string, PrepareBicubicAtlasBoundary64Use> = new Map();
  for (const patch of input.patches) {
    const pcids = patch.controlIds;
    for (let side: number = 0; side < 4; side++) {
      const slots = sides[side]!;
      const id0: number = pcids[slots[0]!]!;
      const id1: number = pcids[slots[1]!]!;
      const id2: number = pcids[slots[2]!]!;
      const id3: number = pcids[slots[3]!]!;
      const ids: number[] = [id0, id1, id2, id3];
      const reverse: boolean =
        id0 !== id3 ? id0 > id3 : id1 !== id2 ? id1 > id2 : false;
      const key: string = reverse
        ? `${id3},${id2},${id1},${id0}`
        : `${id0},${id1},${id2},${id3}`;
      const use: PrepareBicubicAtlasBoundary64Use = {
        patch: patch.id,
        side: side as 0 | 1 | 2 | 3,
        ids,
        reverse,
      };
      let group: PrepareBicubicAtlasBoundary64Use[] | undefined = groups.get(key);
      if (group === undefined) {
        group = [];
        groups.set(key, group);
      }
      group.push(use);
      uses.set(`${patch.id}:${side}`, use);
    }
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
      (binding.side !== 0 &&
        binding.side !== 1 &&
        binding.side !== 2 &&
        binding.side !== 3) ||
      !curves.has(binding.authority) ||
      !binding.normalFan.trim() ||
      explicit.has(key)
    )
      throw new Error(
        "A patch side requires one valid oriented canonical binding",
      );
    const first: IAutoMovieCanonicalBoundaryPhase64 = phase(
        binding.start,
        binding.end,
        0,
      ),
      last: IAutoMovieCanonicalBoundaryPhase64 = phase(
        binding.start,
        binding.end,
        1,
      );
    explicit.set(key, binding);
    const controls: AutoMovieBernsteinPolynomial64 = curves.get(
      binding.authority,
    )!;
    const net: AutoMovieBernsteinPolynomial64 =
      AutoMovieGeometryBernsteinSubdivision64.restrict(
        controls,
        Math.min(binding.start, binding.end),
        Math.max(binding.start, binding.end),
      );
    if (binding.start > binding.end) net.reverse();
    net[0] = AutoMovieGeometryBernsteinAlgebra64.value(controls, first.value);
    net[3] = AutoMovieGeometryBernsteinAlgebra64.value(controls, last.value);
    nets?.set(key, net);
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
    const declared: IPrepareBicubicAtlasBoundary64DeclaredItem[] = [];
    for (let gi: number = 0; gi < group.length; ++gi) {
      const use = group[gi]!;
      const binding = explicit.get(`${use.patch}:${use.side}`);
      if (binding !== undefined)
        declared.push({
          binding,
          start: use.reverse ? binding.end : binding.start,
          end: use.reverse ? binding.start : binding.end,
        });
    }
    if (declared.length > 1)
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
      ownCurves.set(
        authority,
        reverse ? [ids[3]!, ids[2]!, ids[1]!, ids[0]!] : ids,
      );
    }
    const start: number = stated?.start ?? 0,
      end: number = stated?.end ?? 1;
    let distinct: boolean = false;
    for (let di: number = 1; di < declared.length; ++di) {
      const candidate = declared[di]!;
      if (
        candidate.binding.authority !== authority ||
        candidate.start !== start ||
        candidate.end !== end
      ) {
        distinct = true;
        break;
      }
    }
    const phaseStart: IAutoMovieCanonicalBoundaryPhase64 = phase(
      start,
      end,
      0,
    );
    const phaseEnd: IAutoMovieCanonicalBoundaryPhase64 = phase(
      start,
      end,
      1,
    );
    const authStartKey: string = `authority:${authority}:${phaseStart.key}`;
    const authEndKey: string = `authority:${authority}:${phaseEnd.key}`;
    for (let gi: number = 0; gi < group.length; ++gi) {
      const use = group[gi]!;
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
        let messages: string[] | undefined = diagnostics.get(use.patch);
        if (messages === undefined) {
          messages = [];
          diagnostics.set(use.patch, messages);
        }
        messages.push(
          "canonical-relation-unqualified: shared complete-edge coefficients have different authoritative intervals; consistent fields remain available, but inter-authority polygonal conformity is unverified",
        );
      }
      unite(
        `control:${use.ids[0]}`,
        use.reverse ? authEndKey : authStartKey,
      );
      unite(
        `control:${use.ids[3]}`,
        use.reverse ? authStartKey : authEndKey,
      );
    }
  }
  const positions: Map<string, AutoMovieVector3Tuple> = new Map(),
    conflicts: Set<string> = new Set();
  for (const constraint of constraints) {
    const key: string = root(`control:${constraint.id}`),
      previous: AutoMovieVector3Tuple | undefined = positions.get(key);
    if (
      previous &&
      (constraint.point[0] !== previous[0] ||
        constraint.point[1] !== previous[1] ||
        constraint.point[2] !== previous[2])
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
          clone(
            (positions.get(root(`control:${id}`)) ?? input.controlsMm[id])!,
          ),
      ),
    );
  function canonicalPoint(
    authority: string,
    phase: IAutoMovieCanonicalBoundaryPhase64,
  ): AutoMovieVector3Tuple {
    const key: string = root(`authority:${authority}:${phase.key}`),
      previous: AutoMovieVector3Tuple | undefined = positions.get(key);
    if (previous) return previous;
    const point: AutoMovieVector3Tuple =
      AutoMovieGeometryBernsteinAlgebra64.value(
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
