import type {
  IAutoMovieJointClearance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { sweepPlanLeaf } from "../model-sweep/sweepPlanLeaf";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import { prepareLowestSinusoid } from "../swivel-arcs/prepareLowestSinusoid";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";

/**
 * Tell what each leaf meets over the range of its joint, once for each joint and thing.
 *
 * The walls that hold a leaf do not count, and neither does what only touches its foot
 * or its head, as the floor under a door does. A thing of several solids is met where
 * the first of them is, and by boxes where one of those that count is no box.
 */
export function jointClearances(
  { leaves, obstacles }: IEnvironmentState.ISweeps,
): IAutoMovieJointClearance[] {
  type V = IAutoMovieVector3;
  const axes = ["x", "y", "z"] as const;
  const result: IAutoMovieJointClearance[] = [];
  if (!leaves.length || !obstacles.length) return result;
  const candidates = collisionIndex(obstacles);
  for (const { placement, leaf, frame, carriers = [], within = [] } of leaves) {
    const met: Map<string, IAutoMovieJointClearance> = new Map();
    const world = preparePoint(frame);
    const { height, width } = leaf;
    const [low, high] = leaf.range;
    const axis = rotateVector(frame.rotation, leaf.axis);
    const pivot = leaf.pivot && world(leaf.pivot);
    const ends: [V, V] = [frame.position, world({ x: width, y: 0, z: 0 })];
    // What rides on another leaf is bounded by the box that its own box sweeps on it.
    const exact = !carriers.length &&
      (pivot ? axis.x === 0 && axis.z === 0 : axis.y === 0);
    const min: V = { x: Infinity, y: Infinity, z: Infinity };
    const max: V = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (
      const p of
      [
        ...ends,
        world({ x: 0, y: height, z: 0 }),
        world({ x: width, y: height, z: 0 }),
      ]
    ) {
      if (!pivot) {
        for (const travel of [low, high]) for (const k of axes) {
          const v = p[k] + axis[k] * travel;
          min[k] = Math.min(min[k], v);
          max[k] = Math.max(max[k], v);
        }
      } else {
        const offset = subtract(p, pivot);
        const centre = add(pivot, scale(axis, dot(axis, offset)));
        const sine = cross(axis, offset);
        for (const k of axes) {
          const a = centre[k];
          const b = p[k] - a;
          const c = sine[k];
          min[k] =
            Math.min(min[k], prepareLowestSinusoid({ a, b, c })(low, high));
          max[k] =
            Math.max(max[k], -prepareLowestSinusoid({ a: -a, b: -b, c: -c })(low, high));
        }
      }
    }
    for (const carrier of carriers) {
      const { pivot, range } = carrier.leaf;
      const way = rotateVector(carrier.frame.rotation, carrier.leaf.axis);
      if (!pivot) for (const k of axes) {
        const ends = range.map((travel) => travel * way[k]);
        min[k] += Math.min(...ends);
        max[k] += Math.max(...ends);
      }
      else {
        const centre = preparePoint(carrier.frame)(pivot);
        let radius: number = 0;
        const along: number[] = [];
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (
          const z of
          [min.z, max.z]
        ) {
          const offset = subtract({ x, y, z }, centre);
          radius = Math.max(radius, length(cross(way, offset)));
          along.push(dot(way, offset));
        }
        const [low, high] = [Math.min(...along), Math.max(...along)];
        for (const k of axes) {
          const across: number = radius *
            Math.sqrt(Math.max(0, 1 - way[k] * way[k]));
          min[k] = centre[k] + Math.min(low * way[k], high * way[k]) - across;
          max[k] = centre[k] + Math.max(low * way[k], high * way[k]) + across;
        }
      }
    }
    for (const { node, bounds, box } of candidates({ min, max })) {
      if (Math.min(max.y, bounds.max.y) - Math.max(min.y, bounds.min.y) <=
        placeWeldDistance([min, max, bounds.min, bounds.max])) continue;
      if (within.some((wall) => node === wall || node.startsWith(wall + "/")))
        continue;
      const pair = { placement, joint: leaf.id, node };
      if (!exact || !box) {
        met.set(node, { ...pair, basis: "bounds", blockedAt: null });
        continue;
      }
      const known: IAutoMovieJointClearance | undefined = met.get(node);
      if (known?.basis === "bounds") continue;
      let first: number | null = null;
      for (const travel of [high, low]) {
        if (!travel && high !== low) continue;
        const phase = sweepPlanLeaf(
          ends,
          box,
          pivot
            ? {
                type: "hinge",
                pivot,
                degrees: travel * Math.sign(axis.y),
              }
            : { type: "slide", direction: axis, metres: travel },
        );
        if (phase === null) continue;
        const hit = phase === 0 ? 0 : phase * travel;
        if (first === null || Math.abs(hit) < Math.abs(first)) first = hit;
        if (!first) break;
      }
      if (
        first === null ||
        known && Math.abs(known.blockedAt) <= Math.abs(first)
      )
        continue;
      met.set(node, { ...pair, basis: "exact", blockedAt: first });
    }
    result.push(...met.values());
  }
  return result;
}
