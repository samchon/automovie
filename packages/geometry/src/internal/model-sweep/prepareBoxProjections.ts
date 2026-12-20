import type {
  IAutoMoviePhysicalShapeBox, IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import {
  type IMotionKeyFraction as F, MOTION_KEY_ZERO as zero,
  addMotionKeyFractions as add, divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as mul, scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as sub, toMotionKeyFraction as fraction,
} from "../exact-polynomials/motionKeyFraction";

// Bullet d3afe761 btBoxBoxDetector.cpp:274-404, dBoxBox2. Retain
// unnormalised axes and signed half-edge projections. Manifold depth
// ranking and its margins do not apply to a first touch. FCL ae86ecde
// test/test_fcl_box_box.cpp:397-459 exercises the edge cross axes.
export function prepareBoxProjections(
  moving: IAutoMoviePhysicalShapeBox | readonly [IAutoMovieVector3, IAutoMovieVector3],
  obstacle: IAutoMoviePhysicalShapeBox,
  frame: IAutoMovieTransform, direction: IAutoMovieVector3,
): (quarter: number, travel: number) => F[][] {
  type V = [F, F, F];
  type Box = [V, V, V, V];
  const pivot: V = vector(frame.translation);
  const local: (v: V) => V = rotation(frame.rotation, true);
  const planar: boolean = !("kind" in moving);
  const [origin, ...edges] = "kind" in moving ? box(moving) : segment(moving);
  const [fixed, ...sides]: Box = box(obstacle);
  const axis: V = vector(direction);
  return (quarter: number, travel: number): F[][] => {
    const turned: V[] = edges.map(turn);
    const offset: V = difference(fixed, plus(turn(origin), times(axis, fraction(travel))));
    // The plan projection of a box is the sum of its three projected
    // edge segments. Its boundary normals and the leaf normal suffice
    // for the planar test, even when a projected edge vanishes.
    const axes: V[] = planar
      ? [...turned, ...sides].map(([x, , z]: V): V => [z, zero, scale(x, -1n)])
      : [...turned, ...sides];
    if (!planar) for (const a of turned) for (const b of sides) axes.push(cross(a, b));
    return axes.map((n: V): F[] => [dot(offset, n), ...turned.map((a: V): F => dot(a, n)),
      ...sides.map((b: V): F => dot(b, n))]);

    function turn(v: V): V {
      // Model hinges rotate about local +Y. Quarter turns are exact
      // coordinate permutations, including for a tilted joint frame.
      const [x, y, z] = v;
      switch ((quarter % 4 + 4) % 4) {
        case 0: return v;
        case 1: return [z, y, scale(x, -1n)];
        case 2: return [scale(x, -1n), y, scale(z, -1n)];
        default: return [scale(z, -1n), y, x];
      }
    }
  };

  function segment(ends: readonly [IAutoMovieVector3, IAutoMovieVector3]): [V, V] {
    const a: V = local(difference(vector(ends[0]), pivot));
    const b: V = local(difference(vector(ends[1]), pivot));
    const edge: V = times(difference(b, a), fraction(0.5));
    return [plus(a, edge), edge];
  }

  function box(shape: IAutoMoviePhysicalShapeBox): Box {
    const world: (v: V) => V = rotation(shape.transform.rotation, false);
    const [x, y, z] = vector(shape.halfExtents);
    return [local(difference(vector(shape.transform.position), pivot)),
      local(world([x, zero, zero])), local(world([zero, y, zero])), local(world([zero, zero, z]))];
  }

  // Bullet d3afe761 LinearMath/btMatrix3x3.h:215-220, setRotation.
  // Dividing by q.q preserves orthogonality even for a rounded unit q.
  function rotation(q: IAutoMovieQuaternion, inverse: boolean): (v: V) => V {
    if (!Number.isFinite(q.w)) throw new RangeError("Unrepresentable box rotation");
    const u: V = vector(q);
    const w: F = fraction(inverse ? -q.w : q.w);
    const norm: F = add(dot(u, u), mul(w, w));
    if (!norm.numerator) throw new RangeError("Missing box orientation");
    const factor: F = divide(fraction(2), norm);
    return (v: V): V => plus(v, times(cross(u, plus(cross(u, v), times(v, w))), factor));
  }

  function vector(v: IAutoMovieVector3): V {
    if (![v.x, v.y, v.z].every(Number.isFinite)) throw new RangeError("Unrepresentable sweep frame");
    return [fraction(v.x), fraction(v.y), fraction(v.z)];
  }

  function times(a: V, b: F): V {
    return [mul(a[0], b), mul(a[1], b), mul(a[2], b)];
  }

  function plus(a: V, b: V): V {
    return [add(a[0], b[0]), add(a[1], b[1]), add(a[2], b[2])];
  }

  function difference(a: V, b: V): V {
    return [sub(a[0], b[0]), sub(a[1], b[1]), sub(a[2], b[2])];
  }

  function dot(a: V, b: V): F {
    return add(add(mul(a[0], b[0]), mul(a[1], b[1])), mul(a[2], b[2]));
  }

  function cross(a: V, b: V): V {
    return [sub(mul(a[1], b[2]), mul(a[2], b[1])), sub(mul(a[2], b[0]), mul(a[0], b[2])),
      sub(mul(a[0], b[1]), mul(a[1], b[0]))];
  }
}
