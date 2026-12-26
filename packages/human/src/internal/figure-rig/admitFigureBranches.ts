import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanBranch,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import { humanFinding } from "../model/humanFinding";

/**
 * Check all authored controls before placing either drawing.
 *
 * Both names of a pair belong to a single declaration. Walk parent paths
 * iteratively so even a malformed long cycle yields the original input paths.
 * Independent links enter the result in name order, after their parents.
 */
export function admitFigureBranches(
  branches: readonly IAutoMovieHumanBranch[],
  roots: ReadonlySet<string>,
  producer: string,
  path: readonly string[] = [],
): { value: IAutoMovieHumanBranch[]; warnings: ReturnType<typeof humanFinding>[] } {
  const owners: Map<string, number> = new Map();
  const duplicates: Set<string> = new Set();
  const errors: ReturnType<typeof humanFinding>[][] = branches.map(() => []);
  const value: IAutoMovieHumanBranch[] = [];
  for (const [i, branch] of branches.entries())
    for (const name of [branch.id, branch.pair]) {
      if (name === undefined) continue;
      if (owners.has(name)) duplicates.add(name);
      else owners.set(name, i);
    }
  const admitted: IAutoMovieHumanBranch[] = branches.map((branch, i) => {
    const { sections, turns, membrane, mass } = branch;
    for (const field of ["id", "pair"] as const) {
      const name: string | undefined = branch[field];
      if (name === undefined) continue;
      if (!name.trim() || name.includes("/") || duplicates.has(name) || roots.has(name))
        issue(i, [field], "a unique nonblank name without a slash, distinct from the original links", name);
    }
    function frame(input: IAutoMovieRigidTransform, field: string): IAutoMovieRigidTransform {
      const { position, rotation } = input;
      const { x, y, z, w } = rotation;
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) > 0)
        return { position, rotation: Q.normalize(rotation) };
      issue(i, [field], "a nonzero rotation quaternion");
      return input;
    }
    const axes: Set<string> = new Set();
    const rotations = turns?.map(({ id, direction, range }, j): IAutoMovieHumanBranch.ITurn => {
      if (!id.trim() || axes.has(id)) issue(i, ["turns", j, "id"], "a unique nonblank axis name", id);
      axes.add(id);
      if (range.least > 0 || range.most < 0)
        issue(i, ["turns", j, "range"], "angle limits containing zero degrees");
      const { x, y, z } = direction;
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 0)
        return { id, direction: V.normalize(direction), range };
      issue(i, ["turns", j, "direction"], "a nonzero axis");
      return { id, direction, range };
    });
    const count: number = sections[0]?.outline.length ?? 0;
    if (sections.length < 2) issue(i, ["sections"], "two or more transverse outlines", sections.length);
    if (membrane) {
      if (!Number.isSafeInteger(membrane.corner) || membrane.corner < 0 || membrane.corner >= count)
        issue(i, ["membrane", "corner"], "an existing corner of the shell", membrane.corner);
      if (membrane.edge.length !== sections.length)
        issue(i, ["membrane", "edge"], "one point per shell section", membrane.edge.length);
    }
    for (const [j, { at, outline }] of sections.entries()) {
      if (j === 0 ? at !== 0 : at <= sections[j - 1]!.at)
        issue(i, ["sections", j, "at"], "increasing axial distances in metres starting at zero", at);
      if (outline.length !== count || count < 3 || !convex(outline))
        issue(i, ["sections", j, "outline"], "corresponding strictly convex counterclockwise outlines");
      if (!membrane) continue;
      const point: IAutoMovieVector2 | undefined = membrane.edge[j];
      const corner: IAutoMovieVector2 | undefined = outline[membrane.corner];
      if (point && corner) {
        const dx: number = point.x - corner.x;
        const dy: number = point.y - corner.y;
        // Detect overflow when forming a membrane edge across the section.
        if (M.overflowsBinary64(dx) || M.overflowsBinary64(dy) || (dx === 0 && dy === 0))
          issue(i, ["membrane", "edge", j], "a representable nonzero span from the shell edge");
      }
    }
    if (branch.decorative && (mass || branch.site))
      issue(i, ["decorative"], "a physical link for a mass or a contact site");
    if (mass && (mass.mass < 0 || Math.min(mass.moments.x, mass.moments.y, mass.moments.z) < 0))
      issue(i, ["mass"], "nonnegative kilograms and moments of inertia");
    return {
      ...branch,
      frame: frame(branch.frame, "frame"),
      ...(branch.site && { site: frame(branch.site, "site") }),
      ...(rotations && { turns: rotations }),
    };
  });
  const done: Set<number> = new Set();
  const order: number[] = branches.map((_, i) => i).sort((a, b) =>
    branches[a]!.id < branches[b]!.id ? -1 : branches[a]!.id > branches[b]!.id ? 1 : 0);
  for (const start of order) {
    if (done.has(start)) continue;
    const path: number[] = [];
    const visiting: Set<number> = new Set();
    let next: number | undefined = start;
    while (next !== undefined && !done.has(next)) {
      if (visiting.has(next)) {
        for (const i of path.slice(path.indexOf(next)))
          issue(i, ["anchor"], "a parent outside this cycle", branches[i]!.anchor);
        break;
      }
      visiting.add(next);
      path.push(next);
      const parent: string = branches[next]!.anchor;
      if (roots.has(parent)) break;
      if (!owners.has(parent) || duplicates.has(parent)) {
        issue(next, ["anchor"], "one existing parent link or unambiguous segment", parent);
        break;
      }
      next = owners.get(parent);
    }
    for (const i of path.reverse()) {
      const branch: IAutoMovieHumanBranch = admitted[i]!;
      const parent: number | undefined = roots.has(branch.anchor) ? undefined : owners.get(branch.anchor);
      if (!errors[i]!.length && parent !== undefined && errors[parent]!.length)
        issue(i, ["anchor"], "a parent whose own declaration can be built", branch.anchor);
      if (!errors[i]!.length) value.push(branch);
      done.add(i);
    }
  }
  return { value, warnings: errors.flat() };

  function issue(i: number, fields: (string | number)[], expected: string, supplied: string | number | null = null): void {
    errors[i]!.push({
      ...humanFinding(producer, fields[0] === "anchor" ? "reference" : "range",
        [...path, "branches", i, ...fields], expected,
        `Segment ${branches[i]!.id} is omitted. It requires ${expected}.`, supplied),
      severity: "warning",
    });
  }
}

/** Every other point must lie strictly left of each oriented supporting line. */
function convex(outline: readonly IAutoMovieVector2[]): boolean {
  return outline.every((a, i) => {
    const j: number = (i + 1) % outline.length;
    const b: IAutoMovieVector2 = outline[j]!;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    // Reject overflow in the edge differences and both signed area products.
    if (M.overflowsBinary64(dx) || M.overflowsBinary64(dy)) return false;
    return outline.every((p, k) => {
      if (k === i || k === j) return true;
      const x: number = p.x - a.x;
      const y: number = p.y - a.y;
      if (M.overflowsBinary64(x) || M.overflowsBinary64(y)) return false;
      const left: number = dx * y;
      const right: number = dy * x;
      if (M.overflowsBinary64(left) || M.overflowsBinary64(right)) return false;
      return left > right;
    });
  });
}
