import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
      if (
        !name.trim() || name.includes("/") || duplicates.has(name) || roots.has(name)
      )
        issue(i, [field], "a unique nonblank name without a slash, distinct from the original links", name);
    }
    function frame(
      input: IAutoMovieRigidTransform,
      field: string,
    ): IAutoMovieRigidTransform {
      const { position, rotation } = input;
      const { x, y, z, w } = rotation;
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z), Math.abs(w)) > 0)
        return { position, rotation: AutoMovieGeometryQuaternion.normalize(rotation) };
      issue(i, [field], "a nonzero rotation quaternion");
      return input;
    }
    const axes: Set<string> = new Set();
    const rotations = turns?.map((
      { id, direction, range },
      j,
    ): IAutoMovieHumanBranch.ITurn => {
      if (!id.trim() || axes.has(id))
        issue(i, ["turns", j, "id"], "a unique nonblank axis name", id);
      axes.add(id);
      if (range.least > 0 || range.most < 0)
        issue(i, ["turns", j, "range"], "angle limits containing zero degrees");
      const { x, y, z } = direction;
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 0)
        return { id, direction: AutoMovieGeometryVector3.normalize(direction), range };
      issue(i, ["turns", j, "direction"], "a nonzero axis");
      return { id, direction, range };
    });
    const count: number = sections[0]?.outline.length ?? 0;
    if (sections.length < 2)
      issue(i, ["sections"], "two or more transverse outlines", sections.length);
    if (membrane) {
      if (
        !Number.isSafeInteger(membrane.corner) || membrane.corner < 0 || membrane.corner >= count
      )
        issue(i, ["membrane", "corner"], "an existing corner of the shell", membrane.corner);
      if (membrane.edge.length !== sections.length)
        issue(i, ["membrane", "edge"], "one point per shell section", membrane.edge.length);
    }
    let previous: readonly IAutoMovieVector2[] | undefined;
    let span: readonly [IAutoMovieVector2, IAutoMovieVector2] | undefined;
    for (const [j, { at, outline }] of sections.entries()) {
      if (j === 0 ? at !== 0 : at <= sections[j - 1]!.at)
        issue(i, ["sections", j, "at"], "increasing axial distances in metres starting at zero", at);
      const valid = outline.length === count && count >= 3 && convex(outline);
      if (!valid)
        issue(i, ["sections", j, "outline"], "corresponding strictly convex counterclockwise outlines");
      else if (previous && at > sections[j - 1]!.at &&
        (!clearStrip(previous, outline, 1) || !clearStrip(outline, previous, -1)))
        issue(i, ["sections", j, "outline"], "corner correspondence without a folded or crossing side");
      previous = valid ? outline : undefined;
      if (!membrane) continue;
      const point: IAutoMovieVector2 | undefined = membrane.edge[j];
      const corner: IAutoMovieVector2 | undefined = outline[membrane.corner];
      if (point && corner) {
        const dx: number = point.x - corner.x;
        const dy: number = point.y - corner.y;
        // Detect overflow when forming a membrane edge across the section.
        if (
          AutoMovieGeometryMath.overflowsBinary64(dx) || AutoMovieGeometryMath.overflowsBinary64(dy) || (dx === 0 && dy === 0)
        )
          {
            issue(i, ["membrane", "edge", j], "a representable nonzero span from the shell edge");
            span = undefined;
          } else {
          // The rails coincide inside the strip iff their two spans
          // are collinear and oppositely directed. Test the determinant
          // on the original corners before comparing component signs.
          if (span && cross(span[0], span[1], corner, point) === 0 &&
              (dx !== 0 ? (dx > 0) !== (span[1].x > span[0].x) : (dy > 0) !== (span[1].y > span[0].y)))
            issue(i, ["membrane", "edge", j], "a membrane whose free edge does not cross its attachment");
          span = [corner, point];
        }
      } else span = undefined;
    }
    if (branch.decorative && (mass || branch.site))
      issue(i, ["decorative"], "a physical link for a mass or a contact site");
    if (
      mass && (mass.mass < 0 || Math.min(mass.moments.x, mass.moments.y, mass.moments.z) < 0)
    )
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
    branches[a]!.id < branches[b]!.id
      ? -1
      : branches[a]!.id > branches[b]!.id
        ? 1
        : 0,
  );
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
        issue(
          next,
          ["anchor"],
          "one existing parent link or unambiguous segment",
          parent,
        );
        break;
      }
      next = owners.get(parent);
    }
    for (const i of path.reverse()) {
      const branch: IAutoMovieHumanBranch = admitted[i]!;
      const parent: number | undefined = roots.has(branch.anchor)
        ? undefined
        : owners.get(branch.anchor);
      if (!errors[i]!.length && parent !== undefined && errors[parent]!.length)
        issue(i, ["anchor"], "a parent whose own declaration can be built", branch.anchor);
      if (!errors[i]!.length) value.push(branch);
      done.add(i);
    }
  }
  return { value, warnings: errors.flat() };

  function issue(
    i: number,
    fields: (string | number)[],
    expected: string,
    supplied: string | number | null = null,
  ): void {
    errors[i]!.push({
      ...humanFinding(producer, fields[0] === "anchor" ? "reference" : "range",
        [...path, "branches", i, ...fields], expected,
        `Segment ${branches[i]!.id} is omitted. It requires ${expected}.`, supplied),
      severity: "warning",
    });
  }
}

// Twice this magnitude still has a finite square. Keep the original
// product checks when a component lies outside the sufficient bound.
const SAFE_COMPONENT = 1e153;

/** A strictly left-turning closed chain is convex exactly when its edges turn once. */
function convex(outline: readonly IAutoMovieVector2[]): boolean {
  if (!outline.every(({ x, y }) => Math.abs(x) <= SAFE_COMPONENT && Math.abs(y) <= SAFE_COMPONENT))
    return supportingLines(outline);
  let turns = 0;
  let a = outline[outline.length - 2]!;
  let b = outline[outline.length - 1]!;
  for (const c of outline) {
    if (!(AutoMovieGeometryBinary64Operations.orient2d(a.x, a.y, b.x, b.y, c.x, c.y) > 0)) return false;
    // Each turn is strictly between zero and pi. Count crossings of
    // the positive horizontal direction in the cyclic edge sequence.
    // Include a horizontal incoming edge only, so a flat base counts once.
    if (b.y <= a.y && c.y > b.y) {
      ++turns;
      if (turns > 1) return false;
    }
    a = b;
    b = c;
  }
  return turns === 1;
}

/** Every other point must lie strictly left of each oriented supporting line. */
function supportingLines(outline: readonly IAutoMovieVector2[]): boolean {
  return outline.every((a, i) => {
    const j: number = (i + 1) % outline.length;
    const b: IAutoMovieVector2 = outline[j]!;
    const dx: number = b.x - a.x;
    const dy: number = b.y - a.y;
    // Reject overflow in the edge differences and both signed area products.
    if (AutoMovieGeometryMath.overflowsBinary64(dx) || AutoMovieGeometryMath.overflowsBinary64(dy)) return false;
    return outline.every((p, k) => {
      if (k === i || k === j) return true;
      const x: number = p.x - a.x;
      const y: number = p.y - a.y;
      if (AutoMovieGeometryMath.overflowsBinary64(x) || AutoMovieGeometryMath.overflowsBinary64(y)) return false;
      const left: number = dx * y;
      const right: number = dy * x;
      if (AutoMovieGeometryMath.overflowsBinary64(left) || AutoMovieGeometryMath.overflowsBinary64(right)) return false;
      return AutoMovieGeometryBinary64Operations.orient2d(a.x, a.y, b.x, b.y, p.x, p.y) > 0;
    });
  });
}

/**
 * Test the triangles with their base on one cap of the strip. The two
 * passes use the same diagonal as buildFigureBranch, in opposite directions.
 * Different strips meet only at a convex cap. Within a strip a wrong meeting
 * must put a longitudinal edge or a diagonal on another triangle.
 *
 * At axial share t the triangle with base PQ and apex R cuts the plane in
 * (1-t)PQ + tR. Thus rail AB meets it away from the caps precisely when
 * the open ray A + u(B-R) meets PQ, where u = t/(1-t). The determinant
 * below is (A-P) cross (B-R), with the two caps normalized to Z = 0, 1.
 */
function clearStrip(
  base: readonly IAutoMovieVector2[], tip: readonly IAutoMovieVector2[], step: 1 | -1,
): boolean {
  const n = base.length;
  for (let i = 0; i < n; ++i) {
    const next = (i + 1) % n;
    const p = base[i]!;
    const q = base[next]!;
    const apex = step === 1 ? i : next;
    const r = tip[apex]!;
    // The two incident rays span the entire strictly convex cap at R.
    // If both lie on the supporting side, so do all the rails. A tie
    // can only be that incident edge, traversed in the cap's CCW order,
    // so the shared corner continues forward without folding back.
    if (cross(p, q, r, tip[(apex + n - 1) % n]!) >= 0 &&
      cross(p, q, r, tip[(apex + 1) % n]!) >= 0) continue;
    for (let j = 0; j < n; ++j) {
      // Both rails ending at the apex bound this face.
      if (j === apex) continue;
      const b = tip[j]!;
      const side = cross(p, q, r, b);
      // Strict convexity places every A on or left of PQ.
      if (side > 0) continue;
      const k = (j + n + step) % n;
      if (hits(base[j]!) || hits(base[k]!)) return false;

      function hits(a: IAutoMovieVector2): boolean {
        if (a === p || a === q) {
          // A shared corner is allowed, a coplanar fold back along PQ is not.
          if (side !== 0) return false;
          const forward = p.x !== q.x
            ? (q.x > p.x) === (b.x > r.x)
            : (q.y > p.y) === (b.y > r.y);
          return forward === (a === p);
        }
        return side < 0 && cross(p, a, r, b) <= 0 && cross(q, a, r, b) >= 0;
      }
    }
  }
  return true;
}

function cross(
  p: IAutoMovieVector2, a: IAutoMovieVector2, r: IAutoMovieVector2, b: IAutoMovieVector2,
): number {
  return AutoMovieGeometryBinary64Operations.orient3d(p.x, p.y, 0, a.x, a.y, 0, r.x, r.y, 1, b.x, b.y, 1);
}
