import type {
  IAutoMovieOpeningClearance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sweepPlanLeaf } from "../model-sweep/sweepPlanLeaf";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import { DEG2RAD, rotateVector } from "../rotation/quaternion";
import { prepareLowestSinusoid } from "../swivel-arcs/prepareLowestSinusoid";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";

export function openingClearances(
  { panels, obstacles }: IEnvironmentState.ISweeps,
): IAutoMovieOpeningClearance[] {
  type V = IAutoMovieVector3;
  const axes = ["x", "y", "z"] as const;
  const result: IAutoMovieOpeningClearance[] = [];
  for (const { building, opening, leaf, frame, carriers = [] } of panels) {
    const world = preparePoint(frame);
    const { motion, height, width } = leaf;
    const axis = rotateVector(frame.rotation, motion.axis);
    const pivot = motion.kind === "revolute" ? world(motion.pivot) : null;
    const ends: [V, V] = [frame.position, world({ x: width, y: 0, z: 0 })];
    // What rides on another leaf is bounded by the box that its own box sweeps on it.
    const exact = !carriers.length && (pivot ? axis.x === 0 && axis.z === 0 : axis.y === 0);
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
        for (const travel of [motion.min, motion.max]) for (const k of axes) {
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
          const lo = motion.min / DEG2RAD;
          const hi = motion.max / DEG2RAD;
          min[k] = Math.min(min[k], prepareLowestSinusoid({ a, b, c })(lo, hi));
          max[k] =
            Math.max(max[k], -prepareLowestSinusoid({ a: -a, b: -b, c: -c })(lo, hi));
        }
      }
    }
    for (const carrier of carriers) {
      const way = rotateVector(carrier.frame.rotation, carrier.motion.axis);
      if (carrier.motion.kind === "prismatic") for (const k of axes) {
        const ends = [carrier.motion.min * way[k], carrier.motion.max * way[k]];
        min[k] += Math.min(...ends);
        max[k] += Math.max(...ends);
      } else {
        const centre = preparePoint(carrier.frame)(carrier.motion.pivot);
        let radius: number = 0;
        const along: number[] = [];
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
          const offset = subtract({ x, y, z }, centre);
          radius = Math.max(radius, length(cross(way, offset)));
          along.push(dot(way, offset));
        }
        const [low, high] = [Math.min(...along), Math.max(...along)];
        for (const k of axes) {
          const across: number = radius * Math.sqrt(Math.max(0, 1 - way[k] * way[k]));
          min[k] = centre[k] + Math.min(low * way[k], high * way[k]) - across;
          max[k] = centre[k] + Math.max(low * way[k], high * way[k]) + across;
        }
      }
    }
    for (const { node, bounds, box } of obstacles) {
      if (axes.some((k) => max[k] < bounds.min[k] || min[k] > bounds.max[k]))
        continue;
      const pair = { building, opening, panel: leaf.id, node };
      if (!exact) {
        result.push({ ...pair, basis: "bounds", blockedAt: null });
        continue;
      }
      let first: number | null = null;
      for (const travel of [motion.max, motion.min]) {
        if (!travel && motion.max !== motion.min) continue;
        const phase = sweepPlanLeaf(
          ends,
          box,
          pivot
            ? {
                type: "hinge",
                pivot,
                degrees: travel / DEG2RAD * Math.sign(axis.y),
              }
            : { type: "slide", direction: axis, metres: travel },
        );
        if (phase === null) continue;
        const hit = phase === 0 ? 0 : phase * travel;
        if (first === null || Math.abs(hit) < Math.abs(first)) first = hit;
        if (!first) break;
      }
      if (first !== null)
        result.push({ ...pair, basis: "exact", blockedAt: first });
    }
  }
  return result;
}
