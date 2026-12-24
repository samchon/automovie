import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import type { GjkEnclosure } from "../physical-shape/gjk/GjkEnclosure";
import type { IGjkEnclosedVector } from "../physical-shape/gjk/IGjkEnclosedVector";
import type { IGjkInterval } from "../physical-shape/gjk/IGjkInterval";
import type { IGjkSupportProbe } from "../physical-shape/gjk/IGjkSupportProbe";
import { certifyGjkDistance } from "../physical-shape/gjk/certifyGjkDistance";
import { probeGjkExact } from "../physical-shape/gjk/probeGjkExact";
import { readGjkAdjacentDouble } from "../physical-shape/gjk/readGjkAdjacentDouble";
import { toGjkExactInterval as exact } from "../physical-shape/gjk/toGjkExactInterval";
import { toGjkExactVector as vector } from "../physical-shape/gjk/toGjkExactVector";
import { scale } from "../vectors/vector3";
import type { IClearanceSolid } from "./IClearanceSolid";

// Godot 7c97c297 modules/jolt_physics/spaces/jolt_physics_direct_space_state_3d.cpp:76-170
// and shapes/jolt_custom_motion_shape.cpp:41-51. A translated convex solid
// sweeps the hull of its endpoints. Testing the prefix preserves crossings
// even if both endpoints are clear. The outer slab is a safe upper bound.
// JoltPhysics 7f019b736a UnitTests/Physics/CastShapeTests.cpp:201-221,655-735.
export function convexClearance(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3,
  gap: number, range: IGjkInterval, math: GjkEnclosure,
): IGjkInterval | null {
  type Bound = AutoMovieGeometryPhysicsGjkTypes.IBound;
  type End = readonly [IClearanceSolid, IGjkEnclosedVector];
  const axis: IGjkEnclosedVector = vector(direction);
  const outer: End = [moving, math.scale(axis, exact(range[1]))];
  const obstacle: End[] = [[fixed, vector({ x: 0, y: 0, z: 0 })]];
  const radius: IGjkInterval = math.add(
    exact(moving.radius),
    exact(fixed.radius),
  );
  // The kernel stops at lower >= floor or upper < floor. The next
  // representable value gives strict separation and inclusive contact.
  const floor: number = readGjkAdjacentDouble(gap, true);
  let seed: IAutoMovieVector3 = direction;
  let [hit, safe] = range;
  const full: Bound = prefix(hit);
  if (full.lower > gap) return null;
  if (full.upper > gap) unresolved(hit, full);
  const speed: number = math.normUpperExact(
    direction.x,
    direction.y,
    direction.z,
  );
  while (math.addUpper(safe, -hit) > PLACEMENT_ACCURACY / speed) {
    const middle: number = hit / 2 + safe / 2;
    if (hit >= middle || middle >= safe)
      throw new RangeError(`Cannot refine ${moving.name} against ${fixed.name} in [${hit}, ${safe}] m`);
    const bound: Bound = prefix(middle);
    if (bound.lower > gap) safe = middle;
    else if (bound.upper <= gap) hit = middle;
    else {
      // A contact may lie exactly on the split. Tighten both sides using
      // only proved prefixes. Never treat an undecided split as a hit.
      const before: number = middle / 2 + safe / 2;
      const after: number = hit / 2 + middle / 2;
      const clear: boolean = before < safe && prefix(before).lower > gap;
      const contact: boolean = after > hit && prefix(after).upper <= gap;
      if (!clear && !contact) unresolved(middle, bound);
      if (clear) safe = before;
      if (contact) hit = after;
    }
  }
  return [hit, safe];

  function prefix(t: number): Bound {
    const sweep: End[] = [outer, [moving, math.scale(axis, exact(t))]];
    const query = (start: IAutoMovieVector3): Bound => certifyGjkDistance(
      sweep,
      obstacle,
      ([solid, shift]: End): IGjkEnclosedVector =>
        math.vectorSum(vector(solid.points[0]!), shift),
      probe,
      radius,
      floor,
      start,
      math,
    );
    let bound: Bound = query(seed);
    if (bound.lower <= gap && bound.upper > gap) bound = query(scale(seed, -1));
    if (bound.axis) seed = bound.axis;
    return bound;
  }

  function probe(
    ends: readonly End[],
    normal: IAutoMovieVector3,
  ): IGjkSupportProbe {
    const [solid, first] = ends[0]!;
    const support: IGjkSupportProbe = probeGjkExact(solid.points, normal);
    if (ends.length === 1) return support;
    const second: IGjkEnclosedVector = ends[1]![1];
    const n: IGjkEnclosedVector = vector(normal);
    const a: number = math.dot(first, n)[1];
    const b: number = math.dot(second, n)[1];
    return {
      point: math.vectorSum(support.point, b > a ? second : first),
      maximum: math.addUpper(support.maximum, Math.max(a, b)),
    };
  }

  function unresolved(t: number, bound: Bound): never {
    throw new RangeError(`Unresolved clearance of ${moving.name} against ${fixed.name} ` +
      `in [${hit}, ${safe}] m. Sweep from ${range[1]} to ${t} m has separation ` +
      `[${bound.lower}, ${bound.upper}] m for gap ${gap} m`);
  }
}
