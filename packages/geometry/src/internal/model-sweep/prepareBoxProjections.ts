import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  divideMotionKeyFractions as divide,
  toMotionKeyFraction as fraction,
  makeMotionKeyFraction,
  multiplyMotionKeyFractions as mul,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as sub,
  MOTION_KEY_ZERO as zero,
  type IMotionKeyFraction as F,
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
  // Precompute orthogonal box edge self-dots (invariant under quarter turns).
  const edgeNorm2: F[] = planar
    ? []
    : [
        dot(edges[0]!, edges[0]!),
        dot(edges[1]!, edges[1]!),
        dot(edges[2]!, edges[2]!),
      ];
  const sideNorm2: F[] = [
    dot(sides[0]!, sides[0]!),
    dot(sides[1]!, sides[1]!),
    dot(sides[2]!, sides[2]!),
  ];
  return (quarter: number, travel: number): F[][] => {
    const turned: V[] = edges.map(turn);
    const offset: V = difference(
      fixed,
      plus(turn(origin), times(axis, fraction(travel))),
    );
    // The plan projection of a box is the sum of its three projected
    // edge segments. Its boundary normals and the leaf normal suffice
    // for the planar test, even when a projected edge vanishes.
    if (planar) {
      const axes: V[] = [...turned, ...sides].map(
        ([x, , z]: V): V => [z, zero, scale(x, -1n)],
      );
      return axes.map((n: V): F[] => [
        dot(offset, n),
        ...turned.map((a: V): F => dot(a, n)),
        ...sides.map((b: V): F => dot(b, n)),
      ]);
    }
    const rows: F[][] = new Array<F[]>(15);
    const t0: V = turned[0]!;
    const t1: V = turned[1]!;
    const t2: V = turned[2]!;
    const s0: V = sides[0]!;
    const s1: V = sides[1]!;
    const s2: V = sides[2]!;
    // Precompute the 3x3 cross-dot matrix M[i][j] = dot(turned[i], sides[j]) once.
    const m00: F = dot(t0, s0);
    const m01: F = dot(t0, s1);
    const m02: F = dot(t0, s2);
    const m10: F = dot(t1, s0);
    const m11: F = dot(t1, s1);
    const m12: F = dot(t1, s2);
    const m20: F = dot(t2, s0);
    const m21: F = dot(t2, s1);
    const m22: F = dot(t2, s2);
    // Moving box face axes (turned[0..2] are mutually orthogonal in Q).
    rows[0] = [dot(offset, t0), edgeNorm2[0]!, zero, zero, m00, m01, m02];
    rows[1] = [dot(offset, t1), zero, edgeNorm2[1]!, zero, m10, m11, m12];
    rows[2] = [dot(offset, t2), zero, zero, edgeNorm2[2]!, m20, m21, m22];
    // Fixed obstacle face axes (sides[0..2] are mutually orthogonal in Q).
    rows[3] = [dot(offset, s0), m00, m10, m20, sideNorm2[0]!, zero, zero];
    rows[4] = [dot(offset, s1), m01, m11, m21, zero, sideNorm2[1]!, zero];
    rows[5] = [dot(offset, s2), m02, m12, m22, zero, zero, sideNorm2[2]!];
    // Edge-edge cross axes n = turned[i] x sides[j]: dot(turned[i], n) = 0 and dot(sides[j], n) = 0 identically.
    let write: number = 6;
    for (let i: number = 0; i < 3; ++i) {
      const a: V = turned[i]!;
      for (let j: number = 0; j < 3; ++j) {
        const n: V = cross(a, sides[j]!);
        rows[write] = [
          dot(offset, n),
          i === 0 ? zero : dot(t0, n),
          i === 1 ? zero : dot(t1, n),
          i === 2 ? zero : dot(t2, n),
          j === 0 ? zero : dot(s0, n),
          j === 1 ? zero : dot(s1, n),
          j === 2 ? zero : dot(s2, n),
        ];
        ++write;
      }
    }
    return rows;

    function turn(v: V): V {
      // Model hinges rotate about local +Y. Quarter turns are exact
      // coordinate permutations, including for a tilted joint frame.
      const [x, y, z] = v;
      switch ((quarter % 4 + 4) % 4) {
        case 0:
          return v;
        case 1:
          return [z, y, scale(x, -1n)];
        case 2:
          return [scale(x, -1n), y, scale(z, -1n)];
        default:
          return [scale(z, -1n), y, x];
      }
    }
  };

  function segment(
    ends: readonly [IAutoMovieVector3, IAutoMovieVector3],
  ): [V, V] {
    const a: V = local(difference(vector(ends[0]), pivot));
    const b: V = local(difference(vector(ends[1]), pivot));
    const edge: V = times(difference(b, a), fraction(0.5));
    return [plus(a, edge), edge];
  }

  function box(shape: IAutoMoviePhysicalShapeBox): Box {
    const world: (v: V) => V = rotation(shape.transform.rotation, false);
    const [x, y, z] = vector(shape.halfExtents);
    return [
      local(difference(vector(shape.transform.position), pivot)),
      local(world([x, zero, zero])),
      local(world([zero, y, zero])),
      local(world([zero, zero, z])),
    ];
  }

  // Bullet d3afe761 LinearMath/btMatrix3x3.h:215-220, setRotation.
  // Dividing by q.q preserves orthogonality even for a rounded unit q.
  function rotation(q: IAutoMovieQuaternion, inverse: boolean): (v: V) => V {
    const u: V = vector(q);
    const w: F = fraction(inverse ? -q.w : q.w);
    const norm: F = add(dot(u, u), mul(w, w));
    if (!norm.numerator) throw new RangeError("Missing box orientation");
    const factor: F = divide(fraction(2), norm);
    return (v: V): V => plus(
      v,
      times(cross(u, plus(cross(u, v), times(v, w))), factor),
    );
  }

  function vector(v: IAutoMovieVector3): V {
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
    const n0: bigint = a[0].numerator * b[0].numerator;
    const n1: bigint = a[1].numerator * b[1].numerator;
    const n2: bigint = a[2].numerator * b[2].numerator;
    let num: bigint = 0n;
    let den: bigint = 1n;
    if (n0 !== 0n) {
      num = n0;
      den = a[0].denominator * b[0].denominator;
    }
    if (n1 !== 0n) {
      const d1: bigint = a[1].denominator * b[1].denominator;
      if (num === 0n) {
        num = n1;
        den = d1;
      } else if (den === d1) {
        num += n1;
      } else {
        num = num * d1 + n1 * den;
        den *= d1;
      }
    }
    if (n2 !== 0n) {
      const d2: bigint = a[2].denominator * b[2].denominator;
      if (num === 0n) {
        num = n2;
        den = d2;
      } else if (den === d2) {
        num += n2;
      } else {
        num = num * d2 + n2 * den;
        den *= d2;
      }
    }
    return makeMotionKeyFraction(num, den);
  }

  function crossPair(a: F, b: F, c: F, d: F): F {
    const n0: bigint = a.numerator * b.numerator;
    const n1: bigint = c.numerator * d.numerator;
    if (n0 === 0n) {
      if (n1 === 0n) return zero;
      return makeMotionKeyFraction(-n1, c.denominator * d.denominator);
    }
    const d0: bigint = a.denominator * b.denominator;
    if (n1 === 0n) return makeMotionKeyFraction(n0, d0);
    const d1: bigint = c.denominator * d.denominator;
    if (d0 === d1) return makeMotionKeyFraction(n0 - n1, d0);
    return makeMotionKeyFraction(n0 * d1 - n1 * d0, d0 * d1);
  }

  function cross(a: V, b: V): V {
    return [
      crossPair(a[1], b[2], a[2], b[1]),
      crossPair(a[2], b[0], a[0], b[2]),
      crossPair(a[0], b[1], a[1], b[0]),
    ];
  }
}
