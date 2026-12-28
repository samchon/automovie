import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { placeOfAsk } from "./placeOfAsk";

/**
 * Signed curvature of the pulling rows at a fixed reference, in step units.
 * The derivative of a carried column by a joint above it is the cross
 * product of that joint's angular column with the carried linear one.
 * Keep both signs here. A negative eigenvalue is what leaves a saddle.
 *
 * A ball's exponential coordinates or a rotating reference need additional
 * terms. In those cases the caller compares slopes of nearby poses.
 *
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio) kinematic Hessians from spatial Jacobians.
 */
export function fixedBends(
  { freedoms, bodies }: Pick<IPoseProblem, "freedoms" | "bodies">,
  { scene }: Pick<IPoseState, "scene">,
  pulls: ReadonlyMap<IPoseRow, number>,
  steps: Float64Array,
): readonly Float64Array[] | null {
  const n: number = freedoms.length;
  let matrix: Float64Array[] | undefined;
  for (const [{ ask, implied, part, tolerance }, share] of pulls) {
    if (share === 0) continue;
    if (!ask || implied) return null;
    if (
      ask.type === "values" ||
      (ask.type === "measure" &&
      ask.reader.type === "coordinate")
    )
      continue;
    if (ask.type === "hold" && ask.surfaces !== null) return null;
    const place = placeOfAsk(ask);
    if (!place || place.a.type !== "fixed" || place.a.body >= 0 || place.b.type !== "fixed" ||
      place.b.body < 0 || (part !== "x" &&
        part !== "y" &&
        part !== "z")) return null;
    const point = moveFrameColumns(scene, place.b);
    if (!point.success || !point.value.chain || !point.value.active)
      return null;
    const { columns, active } = point.value;
    const pull = AutoMovieGeometryQuaternion.rotateVector(
      place.a.transform.rotation,
      { x: 0, y: 0, z: 0, [part]: share / tolerance },
    );
    const read = (row: number, i: number): number =>
      columns[row * (n + 1) + i]! * freedoms[i]!.scale * steps[i]!;
    // The caller can name coordinates in any order. Count them in the
    // order in which the rig applies the axes of this chain.
    const chain = [...active].sort(
      (a, b) => freedoms[a]!.coordinate - freedoms[b]!.coordinate,
    );
    for (let k = 0; k < chain.length; ++k) {
      const i = chain[k]!;
      const { kind, coordinate, body } = freedoms[i]!;
      if (kind === "spin") return null;
      if (kind !== "turn") continue;
      const own = bodies[body]!;
      const { rig } = own;
      const linkIndex: number = own.linkOf !== undefined
        ? own.linkOf[coordinate]!
        : rig.links.findIndex(
            ({ first, count }) => coordinate >= first && coordinate < first + count,
          );
      if (linkIndex < 0 || rig.rig.joints![rig.links[linkIndex]!.joint]!.motion.type !== "axes")
        return null;
      matrix ??= Array.from({ length: n }, () => new Float64Array(n));
      const x = read(3, i);
      const y = read(4, i);
      const z = read(5, i);
      for (let at = k; at < chain.length; ++at) {
        const j = chain[at]!;
        const bend = (pull.y * z - pull.z * y) * read(0, j) +
          (pull.z * x - pull.x * z) * read(1, j) +
          (pull.x * y - pull.y * x) * read(2, j);
        matrix[i]![j] = matrix[i]![j]! + bend;
        if (i !== j) matrix[j]![i] = matrix[j]![i]! + bend;
      }
    }
  }
  return matrix ?? Array.from({ length: n }, () => new Float64Array(n));
}
