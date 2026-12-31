import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryPatchNetwork } from "../../geometry/surface/AutoMovieGeometryPatchNetwork";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { HOLD_LENGTH_TOLERANCE } from "./HOLD_LENGTH_TOLERANCE";
import { evenPatchCounts } from "./evenPatchCounts";
import { fillPatch } from "./fillPatch";
import { holdPatchLengths } from "./holdPatchLengths";
import { refinePatchNetwork } from "./refinePatchNetwork";
import { smoothPatch } from "./smoothPatch";

/** Sample each curve once, then work on the free rows of each disk. */
export function buildPatchNetwork(
  input: AutoMovieGeometryPatchNetwork.IInput,
): IAutoMovieResult<AutoMovieGeometryPatchNetwork.IMesh, IAutoMovieGeometryError, null> {
  const { corners, curves, patches, levels = 0, holds = [] } = input;
  const fail = (path: string, reason: string) => refuseGeometry(
    "construction",
    reason,
    { path },
  );
  if (!Number.isSafeInteger(levels) || levels < 0)
    return fail("$input.levels", "The number of subdivisions must be a nonnegative integer.");
  if (!patches.length)
    return fail("$input.patches", "A network needs a patch.");
  const joints = corners[0]?.weights.length ?? 0;
  const valid = ({ weights }: AutoMovieGeometryPatchNetwork.IPoint): boolean => weights.length === joints &&
    weights.every((value) => value >= 0) && (!joints ||
      weights.some((value) => value > 0));
  for (const [i, point] of corners.entries())
    if (!valid(point))
      return fail(`$input.corners[${i}]`, "Every weight row must have the same width and positive total.");
  const uses: number[][] = curves.map(() => []);
  const direction = new Map<number, boolean>();
  for (const [i, { from, to, controls = [], count }] of curves.entries())
    if (!corners[from] || !corners[to] || from === to || !Number.isSafeInteger(count)
      || count < 1 || !controls.every(valid))
      return fail(`$input.curves[${i}]`, "A side needs two distinct corners, compatible controls and a positive integer count.");

  function connected(path: readonly AutoMovieGeometryPatchNetwork.ISide[], loop: boolean): boolean {
    return path.length > 0 && path.every(({ curve, reverse }, i) => {
      const side = curves[curve];
      if (!side) return false;
      if (!loop && !i) return true;
      const prior = path[(i + path.length - 1) % path.length]!;
      const before = curves[prior.curve];
      return !!before && (prior.reverse ? before.from : before.to) === (reverse ? side.to : side.from);
    });
  }
  for (const [i, patch] of patches.entries()) {
    const path = `$input.patches[${i}]`;
    if (patch.length < 3 || !connected(patch, true))
      return fail(path, "A patch needs a closed ring of three or more sides.");
    const seen = new Set<number>();
    for (const { curve, reverse = false } of patch) {
      const side = curves[curve]!;
      const id = reverse ? side.to : side.from;
      if (
        seen.has(id) ||
        uses[curve]!.length >= 2 ||
        direction.get(curve) === reverse
      )
        return fail(path, "A disk uses each corner once and runs opposite its neighbour along a shared side.");
      seen.add(id);
      direction.set(curve, reverse);
      uses[curve]!.push(i);
    }
  }
  const unused = uses.findIndex((list) => !list.length);
  if (unused >= 0)
    return fail(`$input.curves[${unused}]`, "A curve must lie on the network.");
  const { raised, refused } = evenPatchCounts(input, uses);
  if (refused !== undefined)
    return fail(`$input.patches[${refused}]`, "No free side can give every patch an even boundary.");
  const extra = new Set(raised);
  const pack = ({ position, weights }: AutoMovieGeometryPatchNetwork.IPoint): number[] => {
    const sum = weights.reduce((a, b) => a + b, 0);
    return [...position, ...weights.map((value) => value / sum)];
  };
  const points = corners.map(pack);
  const degrees: number[] = [];
  const sampled = curves.map(({ from, to, controls = [], count }, i) => {
    const steps = count + Number(extra.has(i));
    const ids = [from];
    const row = [points[from]!, ...controls.map(pack), points[to]!];
    degrees.push(row.length - 1);
    for (let j = 1; j < steps; ++j) {
      const t = j / steps;
      const values = row.map((point) => [...point]);
      for (let n = values.length - 1; n > 0; --n)
        for (let k = 0; k < n; ++k)
          for (let c = 0; c < joints + 3; ++c)
            values[k]![c] = (1 - t) * values[k]![c]! + t * values[k + 1]![c]!;
      ids.push(points.push(values[0]!) - 1);
    }
    ids.push(to);
    return ids;
  });
  const read = ({ curve, reverse }: AutoMovieGeometryPatchNetwork.ISide) => reverse
    ? [...sampled[curve]!].reverse()
    : sampled[curve]!;
  for (const [i, { path, metres }] of holds.entries())
    if (metres <= 0 || !connected(path, false))
      return fail(`$input.holds[${i}]`, "A held length needs a connected path and a positive length in metres.");
  if (holds.length > 0) {
    const missed = holdPatchLengths(
      points,
      holds.map(({ path }) =>
        path.flatMap((side, i) => read(side).slice(i ? 1 : 0)),
      ),
      holds.map(({ metres }) => metres),
      sampled.map((ids, i) => ({ ids, degree: degrees[i]! })),
    );
    if (missed >= 0)
      return fail(`$input.holds[${missed}]`, "The path missed its prescribed length by more than 1e-9 metres.");
  }
  let faces: number[][] = [];
  for (const [i, patch] of patches.entries()) {
    const first = points.length;
    const sides = patch.map(read);
    const cells: number[][] = [];
    fillPatch(
      sides,
      () => points.push([]) - 1,
      (face) => {
        cells.push(face);
      },
    );
    if (
      !smoothPatch(points, cells, sides.flatMap((side) => side.slice(0, -1)), first)
    )
      return fail(`$input.patches[${i}]`, "The interior has no regular disk chart.");
    for (const face of cells) faces.push(face);
  }
  for (let level = 0; level < levels; ++level)
    faces = refinePatchNetwork(points, faces, sampled);
  // Refinement inserts rounded midpoints on held borders. Check the chord
  // lengths on the final published rows, including each side's last edge.
  if (levels > 0) for (const [i, { path, metres }] of holds.entries()) {
    let length: number = 0;
    for (const side of path) {
      const ids: number[] = read(side);
      for (let j: number = 1; j < ids.length; ++j) {
        const a: number[] = points[ids[j - 1]!]!;
        const b: number[] = points[ids[j]!]!;
        length += hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
      }
    }
    if (Math.abs(length - metres) <= HOLD_LENGTH_TOLERANCE) continue;
    return fail(`$input.holds[${i}]`, "The refined path missed its prescribed length by more than 1e-9 metres.");
  }
  const border = new Set(sampled.flat());
  const vertices: AutoMovieGeometryPatchNetwork.IMesh["vertices"][number][] = [];
  for (const [i, row] of points.entries()) {
    const weights = row.slice(3).map((value) => Math.max(0, value));
    const total = weights.reduce((a, b) => a + b, 0);
    if (joints && total <= 0)
      return fail("$input.patches", "The interpolated weights have no positive support.");
    vertices.push({
      kind: i < corners.length ? "corner" : border.has(i) ? "curve" : "interior",
      position: [row[0]!, row[1]!, row[2]!],
      weights: weights.map((value) => value / total),
    });
  }
  return { success: true, value: { vertices, faces, curves: sampled, raised } };
}
