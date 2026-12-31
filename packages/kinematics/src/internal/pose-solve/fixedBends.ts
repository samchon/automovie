import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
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
  { freedoms, bodies, bodyIndex }: Pick<IPoseProblem, "freedoms" | "bodies"> &
    Partial<Pick<IPoseProblem, "bodyIndex">>,
  { scene }: Pick<IPoseState, "scene">,
  pulls: ReadonlyMap<IPoseRow, number>,
  steps: Float64Array,
): IBends {
  const n: number = freedoms.length;
  const matrix = Array.from({ length: n }, () => new Float64Array(n));
  const numeric = new Map<IPoseRow, number>();
  const isMovingBody = (body: number): boolean =>
    bodyIndex !== undefined
      ? bodyIndex.has(body)
      : bodies.some((one) => one.body === body);
  for (const [row, share] of pulls)
    if (share !== 0 && !accumulate(row, share)) numeric.set(row, share);
  return { matrix, numeric };

  function accumulate({ ask, implied, part, tolerance }: IPoseRow, share: number): boolean {
    if (!ask || implied) return false;
    if (
      ask.type === "values" ||
      (ask.type === "measure" &&
      ask.reader.type === "coordinate")
    )
      return true;
    if (ask.type === "hold" && ask.surfaces !== null) return false;
    const place = placeOfAsk(ask);
    if (
      !place ||
      place.a.type !== "fixed" ||
      (place.a.body >= 0 && isMovingBody(place.a.body)) ||
      place.b.type !== "fixed" ||
      place.b.body < 0 ||
      (part !== "x" && part !== "y" && part !== "z")
    )
      return false;
    let referenceRotation: IAutoMovieQuaternion = place.a.transform.rotation;
    if (place.a.body >= 0) {
      const anchor = placeFrame(scene.placing, place.a);
      if (!anchor.success) return false;
      referenceRotation = anchor.value.at.rotation;
    }
    const point = moveFrameColumns(scene, place.b);
    if (!point.success || !point.value.chain || !point.value.active)
      return false;
    const { columns, active } = point.value;
    const pull = AutoMovieGeometryQuaternion.rotateVector(
      referenceRotation,
      { x: 0, y: 0, z: 0, [part]: share / tolerance },
    );
    const read = (row: number, i: number): number =>
      columns[row * (n + 1) + i]! * freedoms[i]!.scale * steps[i]!;
    // The caller can name coordinates in any order. Count them in the
    // order in which the rig applies the axes of this chain.
    const chain = [...active].sort(
      (a, b) => freedoms[a]!.coordinate - freedoms[b]!.coordinate,
    );
    // Reject any ball joint in the chain up front so partial writes cannot escape.
    for (let k = 0; k < chain.length; ++k) {
      const { kind, coordinate, body } = freedoms[chain[k]!]!;
      if (kind !== "turn") continue;
      const own = bodies[body]!;
      const { rig } = own;
      const linkIndex: number = own.linkOf !== undefined
        ? own.linkOf[coordinate]!
        : rig.links.findIndex(
            ({ first, count }) => coordinate >= first && coordinate < first + count,
          );
      if (linkIndex < 0 || rig.rig.joints![rig.links[linkIndex]!.joint]!.motion.type !== "axes")
        return false;
    }
    for (let k = 0; k < chain.length; ++k) {
      const i = chain[k]!;
      const { kind } = freedoms[i]!;
      if (kind !== "turn" && kind !== "spin") continue;
      const x = read(3, i);
      const y = read(4, i);
      const z = read(5, i);
      if (kind === "spin") {
        // Root spin applies exp([w]_x) R_0 about the root origin:
        // d^2 p / (dw_i dw_j) = 0.5 * (w_i x v_j + w_j x v_i),
        // d^2 p / (dw_i dq_j) = w_i x v_j for joints below the root, and 0 for root shift.
        const vix = read(0, i);
        const viy = read(1, i);
        const viz = read(2, i);
        for (let at = k; at < chain.length; ++at) {
          const j = chain[at]!;
          const otherKind = freedoms[j]!.kind;
          if (otherKind === "shift") continue;
          const vjx = read(0, j);
          const vjy = read(1, j);
          const vjz = read(2, j);
          const ij = (pull.y * z - pull.z * y) * vjx +
            (pull.z * x - pull.x * z) * vjy +
            (pull.x * y - pull.y * x) * vjz;
          let bend: number = ij;
          if (otherKind === "spin" && i !== j) {
            const ox = read(3, j);
            const oy = read(4, j);
            const oz = read(5, j);
            const ji = (pull.y * oz - pull.z * oy) * vix +
              (pull.z * ox - pull.x * oz) * viy +
              (pull.x * oy - pull.y * ox) * viz;
            bend = 0.5 * (ij + ji);
          }
          matrix[i]![j] = matrix[i]![j]! + bend;
          if (i !== j) matrix[j]![i] = matrix[j]![i]! + bend;
        }
        continue;
      }
      for (let at = k; at < chain.length; ++at) {
        const j = chain[at]!;
        const bend = (pull.y * z - pull.z * y) * read(0, j) +
          (pull.z * x - pull.x * z) * read(1, j) +
          (pull.x * y - pull.y * x) * read(2, j);
        matrix[i]![j] = matrix[i]![j]! + bend;
        if (i !== j) matrix[j]![i] = matrix[j]![i]! + bend;
      }
    }
    return true;
  }
}

interface IBends {
  readonly matrix: readonly Float64Array[];
  /** Rows still requiring differences of their slopes. */
  readonly numeric: ReadonlyMap<IPoseRow, number>;
}
