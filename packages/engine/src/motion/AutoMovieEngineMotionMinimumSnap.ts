import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * A trajectory that minimizes integrated squared snap at fixed key times.
 *
 * Position, velocity, acceleration and jerk are continuous across keys.
 * The trajectory may overshoot between keys. Use
 * `AutoMovieEngineMotionKeyCurve` when a channel must stay monotone.
 */
export namespace AutoMovieEngineMotionMinimumSnap {
  /** A point the curve passes. */
  export interface IKey {
    /** Finite film seconds, strictly increasing. */
    time: number;

    /** The point, world metres. */
    position: IAutoMovieVector3;

    /** World metres per second. When absent, zero at the ends and free inside. */
    velocity?: IAutoMovieVector3;

    /** World metres per second squared. Free at any key when absent. */
    acceleration?: IAutoMovieVector3;
  }

  /** The curve at a second. */
  export interface IState {
    /** The point, world metres. */
    position: IAutoMovieVector3;

    /** Metres per second. */
    velocity: IAutoMovieVector3;

    /** Metres per second squared. */
    acceleration: IAutoMovieVector3;

    /** Metres per second cubed. */
    jerk: IAutoMovieVector3;

    /** Metres per second to the fourth. */
    snap: IAutoMovieVector3;
  }

  /** A prepared curve. */
  export interface IPrepared {
    /** The first key's film second. */
    start: number;

    /** The last key's film second. */
    end: number;

    /** Read at film second `t`, clamped to the end states including rates. */
    at: (t: number) => IState;
  }

  /** Why a curve is refused. */
  export type RefusalKind = "keys" | "seconds" | "precision";

  /**
   * Prepare the least-snap trajectory through the authored key states.
   *
   * Jerk is free at every key. Each interior key shares its derivatives
   * between the two adjacent segments. An exact interior key reads the
   * following segment's snap.
   *
   * Uses the fixed/free derivative formulation of Richter, Bry and Roy
   * (ISRR 2013, section 3.3, equations 10–13). Preparation factors one dense system
   * shared by the three axes. For `n` keys it costs `O(n³)` time and `O(n²)`
   * workspace. Reads keep `O(n)` prepared data and take `O(log n)` time.
   *
   * @param keys At least two keys on the film clock, in increasing order.
   * @returns The trajectory or a refusal. `keys` asks for at least two keys.
   *   `seconds` identifies the first key that needs to move later. `precision`
   *   identifies a span outside the usable arithmetic range or a fit that
   *   exceeds binary64 arithmetic or the shared solver's pivot bound.
   * @see https://groups.csail.mit.edu/rrg/papers/Richter_ISRR13.pdf
   */
  export function prepare(
    keys: readonly IKey[],
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    if (keys.length < 2)
      return {
        success: false,
        type: "keys",
        axis: "keys",
        value: keys.length,
        feasible: { type: "range", minimum: 2, maximum: null, unit: "keys" },
        fix: "Give at least two keys.",
      };
    const times: number[] = [];
    for (const key of keys) {
      const previous: number | undefined = times[times.length - 1];
      if (previous !== undefined && !(key.time > previous))
        return {
          success: false,
          type: "seconds",
          axis: `keys[${times.length}].time`,
          value: key.time,
          feasible: null,
          fix: `Move the key strictly after ${previous} seconds.`,
        };
      times.push(key.time);
    }

    const durations: number[] = [];
    let shortest: number = Infinity;
    for (let index: number = 1; index < times.length; ++index) {
      const duration: number = times[index]! - times[index - 1]!;
      durations.push(duration);
      shortest = Math.min(shortest, duration);
    }
    const spans: ISpan[] = [];
    for (const [index, duration] of durations.entries()) {
      const inverse: number = 1 / duration;
      const weight: number = (shortest / duration) ** 7;
      const square: number = duration * duration;
      const cube: number = square * duration;
      if (!(weight > 0) || !Number.isFinite(cube + inverse ** 4))
        return precision(
          `keys[${index + 1}].time`,
          duration,
          "Use key intervals closer to one second and to each other.",
        );
      const from: IAutoMovieVector3 = keys[index]!.position;
      const to: IAutoMovieVector3 = keys[index + 1]!.position;
      spans.push({
        inverse,
        weight,
        scales: [1, duration, square, cube],
        displacement: { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z },
      });
    }

    const fixed: (IAutoMovieVector3 | undefined)[] = keys.flatMap(
      (key: IKey, index: number): (IAutoMovieVector3 | undefined)[] => [
        key.position,
        key.velocity ??
          (index === 0 || index === keys.length - 1 ? ZERO : undefined),
        key.acceleration,
        undefined,
      ],
    );
    const derivatives: IAutoMovieVector3[] | null = fit(spans, fixed);
    if (derivatives === null)
      return precision(
        "keys",
        keys.length,
        "Use more even key spacing or reduce the magnitudes of the key states.",
      );
    const segments: ((t: number) => IState)[] = [];
    for (const [index, span] of spans.entries()) {
      const segment: ((t: number) => IState) | null = prepareSegment(
        span,
        derivatives.slice(index * 4, index * 4 + 8),
        times[index]!,
        index === spans.length - 1 ? times[index + 1]! : undefined,
      );
      if (segment === null)
        return precision(
          `keys[${index + 1}].time`,
          durations[index]!,
          "Use wider key spacing or reduce the magnitudes of the key states.",
        );
      segments.push(segment);
    }
    const start: number = times[0]!;
    const end: number = times[times.length - 1]!;
    const first: (t: number) => IState = segments[0]!;
    const last: (t: number) => IState = segments[segments.length - 1]!;
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        times.length,
        (index: number): number => times[index]!,
        "next",
      );
    return {
      success: true,
      value: {
        start,
        end,
        at: (t: number): IState => {
          if (t <= start) return first(start);
          if (t >= end) return last(end);
          return segments[locate(t)]!(t);
        },
      },
    };
  }

  /** Scaling from physical derivatives to the segment's unit polynomial. */
  interface ISpan {
    inverse: number;
    weight: number;
    scales: readonly number[];
    displacement: IAutoMovieVector3;
  }

  /** Default end velocity and local displacement origin. */
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  /**
   * Columns of the unit-interval inverse endpoint constraint matrix `A⁻¹`.
   * Coefficients ascend from the constant term. The local position at the
   * first key is zero, so its basis column is omitted. The remaining columns
   * are in endpoint and derivative order. Richter, Bry and Roy, equations 7
   * and 10.
   */
  const BASIS: readonly (readonly number[])[] = [
    [0, 1, 0, 0, -20, 45, -36, 10],
    [0, 0, 1 / 2, 0, -5, 10, -15 / 2, 2],
    [0, 0, 0, 1 / 6, -2 / 3, 1, -2 / 3, 1 / 6],
    [0, 0, 0, 0, 35, -84, 70, -20],
    [0, 0, 0, 0, -15, 39, -34, 10],
    [0, 0, 0, 0, 5 / 2, -7, 13 / 2, -2],
    [0, 0, 0, 0, -1 / 6, 1 / 2, -1 / 2, 1 / 6],
  ];

  /** Derivative orders of the retained columns of `BASIS`. */
  const ORDERS: readonly number[] = [1, 2, 3, 0, 1, 2, 3];

  /** Fourth-derivative factors for monomials of degree four through seven. */
  const SNAP_FACTORS: readonly number[] = [24, 120, 360, 840];

  /** Integrate all products of unit snap polynomials exactly before division. */
  const COST: readonly (readonly number[])[] = BASIS.map(
    (left: readonly number[]): number[] =>
      BASIS.map((right: readonly number[]): number => {
        let sum: number = 0;
        for (let i: number = 0; i < 4; ++i)
          for (let j: number = 0; j < 4; ++j)
            // 420 is divisible by every integrated monomial's denominator.
            sum +=
              left[i + 4]! *
              SNAP_FACTORS[i]! *
              (right[j + 4]! * SNAP_FACTORS[j]!) *
              (420 / (i + j + 1));
        return sum / 420;
      }),
  );

  /**
   * Assemble and solve equation 13 for the free waypoint derivatives.
   *
   * Compare `solveLinear` and `computeQuadraticCostJacobian` in
   * ethz-asl/mav_trajectory_generation at 7aeebd9f819217502fd1c5489da49efadf90d411,
   * mav_trajectory_generation/include/mav_trajectory_generation/impl/polynomial_optimization_linear_impl.h.
   */
  function fit(
    spans: readonly ISpan[],
    fixed: readonly (IAutoMovieVector3 | undefined)[],
  ): IAutoMovieVector3[] | null {
    let size: number = 0;
    const columns: number[] = fixed.map(
      (value: IAutoMovieVector3 | undefined): number =>
        value === undefined ? size++ : -1,
    );
    const matrix: number[][] = Array.from({ length: size }, (): number[] =>
      new Array<number>(size).fill(0),
    );
    const right: IAutoMovieVector3[] = Array.from(
      { length: size },
      (): IAutoMovieVector3 => ({ ...ZERO }),
    );
    for (const [spanIndex, span] of spans.entries()) {
      const offset: number = spanIndex * 4 + 1;
      // Integrating squared snap on a span contributes duration ** -7.
      // A common multiplier of shortest ** 7 leaves the minimum unchanged.
      for (let i: number = 0; i < BASIS.length; ++i) {
        const row: number = columns[offset + i]!;
        if (row < 0) continue;
        const scale: number = span.weight * span.scales[ORDERS[i]!]!;
        for (let j: number = 0; j < BASIS.length; ++j) {
          const order: number = ORDERS[j]!;
          const entry: number = COST[i]![j]! * scale * span.scales[order]!;
          const column: number = columns[offset + j]!;
          if (column >= 0) matrix[row]![column]! += entry;
          else {
            const value: IAutoMovieVector3 =
              order === 0 ? span.displacement : fixed[offset + j]!;
            right[row]!.x -= entry * value.x;
            right[row]!.y -= entry * value.y;
            right[row]!.z -= entry * value.z;
          }
        }
      }
    }

    // A zero-cost variation is one cubic across the trajectory. Its end
    // positions and velocities vanish, so it is zero. Equilibrate the positive
    // definite free block before applying the shared relative pivot bound.
    const diagonal: number[] = matrix.map((row: number[], i: number): number =>
      Math.sqrt(row[i]!),
    );
    if (
      diagonal.some(
        (value: number): boolean => !(value > 0) || !Number.isFinite(value),
      )
    )
      return null;
    for (let i: number = 0; i < size; ++i)
      for (let j: number = 0; j < size; ++j)
        matrix[i]![j]! = matrix[i]![j]! / diagonal[i]! / diagonal[j]!;
    const solve: ((right: readonly number[]) => number[]) | null =
      AutoMovieEngineMath.prepareLinearSystem(matrix);
    if (solve === null) return null;
    const x: number[] = solve(
      right.map(
        (value: IAutoMovieVector3, i: number): number => value.x / diagonal[i]!,
      ),
    );
    const y: number[] = solve(
      right.map(
        (value: IAutoMovieVector3, i: number): number => value.y / diagonal[i]!,
      ),
    );
    const z: number[] = solve(
      right.map(
        (value: IAutoMovieVector3, i: number): number => value.z / diagonal[i]!,
      ),
    );
    const derivatives: IAutoMovieVector3[] = fixed.map(
      (
        value: IAutoMovieVector3 | undefined,
        index: number,
      ): IAutoMovieVector3 => {
        if (value !== undefined) return value;
        const column: number = columns[index]!;
        const scale: number = diagonal[column]!;
        return {
          x: x[column]! / scale,
          y: y[column]! / scale,
          z: z[column]! / scale,
        };
      },
    );
    return derivatives.every(finiteVector) ? derivatives : null;
  }

  /** Prepare all five physical derivatives for a segment's unit parameter. */
  function prepareSegment(
    span: ISpan,
    endpoints: readonly IAutoMovieVector3[],
    start: number,
    end: number | undefined,
  ): ((t: number) => IState) | null {
    const inverse: number = span.inverse;
    const coefficients: IAutoMovieVector3[] = [{ ...endpoints[0]! }];
    for (let power: number = 1; power < 8; ++power) {
      const coefficient: IAutoMovieVector3 = { ...ZERO };
      for (let j: number = 0; j < BASIS.length; ++j) {
        const order: number = ORDERS[j]!;
        const value: IAutoMovieVector3 =
          order === 0 ? span.displacement : endpoints[j + 1]!;
        const weight: number = BASIS[j]![power]! * span.scales[order]!;
        coefficient.x += weight * value.x;
        coefficient.y += weight * value.y;
        coefficient.z += weight * value.z;
      }
      coefficients.push(coefficient);
    }
    const polynomials: IAutoMovieVector3[][] = [coefficients];
    for (let order: number = 1; order <= 4; ++order)
      polynomials.push(
        polynomials[order - 1]!.slice(1).map(
          (
            coefficient: IAutoMovieVector3,
            index: number,
          ): IAutoMovieVector3 => {
            const multiplier: number = (index + 1) * inverse;
            return {
              x: coefficient.x * multiplier,
              y: coefficient.y * multiplier,
              z: coefficient.z * multiplier,
            };
          },
        ),
      );
    if (
      !polynomials.every((polynomial: readonly IAutoMovieVector3[]): boolean =>
        polynomial.every(finiteVector),
      )
    )
      return null;
    const [position, velocity, acceleration, jerk, snap] =
      polynomials.map(preparePolynomial);
    const first: () => IState = prepareEndpoint(endpoints, 0, snap!(0));
    const last: (() => IState) | undefined =
      end === undefined ? undefined : prepareEndpoint(endpoints, 4, snap!(1));
    return (t: number): IState => {
      if (t === start) return first();
      if (t === end) return last!();
      const u: number = (t - start) * inverse;
      return {
        position: position!(u),
        velocity: velocity!(u),
        acceleration: acceleration!(u),
        jerk: jerk!(u),
        snap: snap!(u),
      };
    };
  }

  /** Preserve exact knot values and return fresh vectors on every read. */
  function prepareEndpoint(
    endpoints: readonly IAutoMovieVector3[],
    offset: number,
    snap: IAutoMovieVector3,
  ): () => IState {
    const position: IAutoMovieVector3 = { ...endpoints[offset]! };
    const velocity: IAutoMovieVector3 = { ...endpoints[offset + 1]! };
    const acceleration: IAutoMovieVector3 = { ...endpoints[offset + 2]! };
    const jerk: IAutoMovieVector3 = { ...endpoints[offset + 3]! };
    return (): IState => ({
      position: { ...position },
      velocity: { ...velocity },
      acceleration: { ...acceleration },
      jerk: { ...jerk },
      snap: { ...snap },
    });
  }

  /** Evaluate one prepared vector polynomial by Horner's rule. */
  function preparePolynomial(
    coefficients: readonly IAutoMovieVector3[],
  ): (u: number) => IAutoMovieVector3 {
    const final: number = coefficients.length - 1;
    const leading: IAutoMovieVector3 = coefficients[final]!;
    return (u: number): IAutoMovieVector3 => {
      let { x, y, z } = leading;
      for (let i: number = final - 1; i >= 0; --i) {
        const coefficient: IAutoMovieVector3 = coefficients[i]!;
        x = x * u + coefficient.x;
        y = y * u + coefficient.y;
        z = z * u + coefficient.z;
      }
      return { x, y, z };
    };
  }

  /** Check that prepared arithmetic produced representable components. */
  function finiteVector(value: IAutoMovieVector3): boolean {
    return (
      Number.isFinite(value.x) &&
      Number.isFinite(value.y) &&
      Number.isFinite(value.z)
    );
  }

  /** Report the input span or fit that binary64 could not prepare. */
  function precision(
    axis: string,
    value: number,
    fix: string,
  ): IAutoMovieEngineRefusal<"precision"> {
    return {
      success: false,
      type: "precision",
      axis,
      value,
      feasible: null,
      fix,
    };
  }
}
