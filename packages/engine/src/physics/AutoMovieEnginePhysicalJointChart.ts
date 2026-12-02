import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

/**
 * A joint's sequential chart: the relative rotation as an intrinsic Tait-Bryan
 * composition `q = R_i(a) R_j(b) R_k(c)` about three distinct joint-frame axes
 * in a declared order, each angle the coordinate of its axis. The decomposition
 * is Shoemake's (1994, "Euler Angle Conversion", Graphics Gems IV): with `M`
 * the rotation's matrix and `s` +1 for a cyclic order and -1 otherwise, `sin b
 * = s M[i][k]`, `a = atan2(-s M[j][k], M[k][k])` and `c = atan2(-s M[i][j],
 * M[i][i])`; at `cos b = 0` the first and last axes align and the whole turn is
 * given to the first.
 */
export namespace AutoMovieEnginePhysicalJointChart {
  /**
   * The three angles of a rotation in the order's chart.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From a unit quaternion, the angles about `order[0]`, `order[1]`
   *   and `order[2]`, radians.
   */
  export function prepareAngles(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (rotation: IAutoMovieQuaternion) => number[] {
    const [i, j, k]: number[] = indices(order);
    const s: number = (j! - i! + 3) % 3 === 1 ? 1 : -1;
    return (rotation: IAutoMovieQuaternion): number[] => {
      const m: number[][] = matrix(rotation);
      const sine: number = Math.max(-1, Math.min(1, s * m[i!]![k!]!));
      const b: number = Math.asin(sine);
      const cosine: number = Math.sqrt(
        m[i!]![i!]! * m[i!]![i!]! + m[i!]![j!]! * m[i!]![j!]!,
      );
      if (cosine > 1e-12)
        return [
          Math.atan2(-s * m[j!]![k!]!, m[k!]![k!]!),
          b,
          Math.atan2(-s * m[i!]![j!]!, m[i!]![i!]!),
        ];
      return [Math.atan2(s * m[k!]![j!]!, m[j!]![j!]!), b, 0];
    };
  }

  /**
   * A joint's angles of a rotation in its chart.
   *
   * A joint whose locked axes lead its order (an elbow's adduction before its
   * flexion and twist, a knee's two before its flexion) moves only on `R_j(b)
   * R_k(c)`, or `R_k(c)`: its free angles are read on that family directly, the
   * locked ones zero. The last axis's image `R e_k` is turned about `e_j` by `b
   * = atan2(R e_k . (e_j x e_k), R e_k . e_k)`, since `R_j(b) e_k = cos b e_k +
   * sin b (e_j x e_k)`, and `c` is the twist about `e_k` of what is left,
   * `R_j(-b) R` (the swing-twist decomposition, Dobrowolski 2015, "Swing-twist
   * decomposition in Clifford algebra"). On the family this is the chart's own
   * reading; off it, it drops the locked turn the way the solver's position
   * pass removes it. Unlike the Tait-Bryan extraction, it has no singularity at
   * a quarter turn of the middle axis: an elbow flexed a right angle has its
   * middle axis there, where the extraction trades the locked first angle
   * against the twist and reads a locked turn of 120 degrees in a joint that
   * has none.
   *
   * Any other joint is read by the extraction, of the chart's two triples that
   * give the rotation (`(a, b, c)` and `(a + pi, pi - b, c + pi)`, each wrapped
   * into a turn about zero), the one nearest the joint's ranges: the least
   * summed distance of each angle from its free axis's range, or from zero for
   * a locked axis. A middle angle past a quarter turn, which the extraction
   * folds back, is then read as the rig composes it.
   *
   * Either way, an angle and the same angle a whole turn either way are one
   * rotation, so each is read at the turn nearest its range: a half turn on a
   * range ending at -pi reads -pi, whichever sign the rounding gave it.
   *
   * @param joint The joint's chart and free axes.
   * @returns From a unit quaternion, the angles, in the chart's order, radians.
   * @throws {Error} When the joint declares no chart.
   */
  export function prepareNearest(
    joint: AutoMovieEnginePhysicalJointChart.IJoint,
  ): (rotation: IAutoMovieQuaternion) => number[] {
    if (joint.order === undefined)
      throw new Error("A joint without a chart has no chart angles");
    const order: readonly IAutoMoviePhysicalJointAxis["axis"][] = joint.order;
    const bounds: readonly IBound[] = order.map(
      (axis: IAutoMoviePhysicalJointAxis["axis"]): IBound => {
        const range: IRange | undefined = joint.axes.find(
          (candidate: IRange): boolean => candidate.axis === axis,
        );
        return {
          free: range !== undefined,
          low: range?.minimum ?? 0,
          high: range?.maximum ?? 0,
        };
      },
    );
    function excess(value: number, at: number): number {
      const bound: IBound = bounds[at]!;
      return Math.max(0, bound.low - value, value - bound.high);
    }
    const turn: number = 2 * Math.PI;
    function nearestTurn(values: readonly number[]): number[] {
      return values.map((value: number, at: number): number => {
        const lower: number = value - turn;
        const upper: number = value + turn;
        const original: number = excess(value, at);
        const below: number = excess(lower, at);
        const above: number = excess(upper, at);
        if (below < original) return above < below ? upper : lower;
        return above < original ? upper : value;
      });
    }
    const leading: number = bounds.findIndex(
      (bound: IBound): boolean => bound.free,
    );
    if (
      (leading === 1 || leading === 2) &&
      bounds.slice(leading).every((bound: IBound): boolean => bound.free)
    ) {
      const led: (rotation: IAutoMovieQuaternion) => number[] = prepareLed(
        order,
        leading,
      );
      return (rotation: IAutoMovieQuaternion): number[] =>
        nearestTurn(led(rotation));
    }
    const angles: (rotation: IAutoMovieQuaternion) => number[] =
      prepareAngles(order);
    function distance(values: readonly number[]): number {
      return values.reduce(
        (sum: number, value: number, at: number): number =>
          sum + excess(value, at),
        0,
      );
    }
    return (rotation: IAutoMovieQuaternion): number[] => {
      const first: number[] = nearestTurn(angles(rotation));
      const second: number[] = nearestTurn([
        wrap(first[0]! + Math.PI),
        wrap(Math.PI - first[1]!),
        wrap(first[2]! + Math.PI),
      ]);
      return distance(second) < distance(first) ? second : first;
    };
  }

  /**
   * The rotation of three angles in the order's chart.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From the angles about them, radians, the unit quaternion
   *   `R_order[0] R_order[1] R_order[2]`.
   */
  export function prepareCompose(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (values: readonly number[]) => IAutoMovieQuaternion {
    const turns: readonly ((angle: number) => IAutoMovieQuaternion)[] =
      order.map(prepareTurn);
    return (values: readonly number[]): IAutoMovieQuaternion =>
      turns.reduce(
        (
          q: IAutoMovieQuaternion,
          turn: (angle: number) => IAutoMovieQuaternion,
          at: number,
        ): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.multiply(q, turn(values[at]!)),
        { x: 0, y: 0, z: 0, w: 1 },
      );
  }

  /**
   * The unit vectors of the chart's axes at a rotation, in the joint frame:
   * each axis turned by the rotations composed before it, the joint's motion
   * subspace at that configuration.
   *
   * @param order Three distinct joint-frame axes, in composition order.
   * @returns From the rotation's angles, as `prepareAngles` reads them, each
   *   axis's current direction, in `order`'s order.
   */
  export function prepareDirections(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): (values: readonly number[]) => IAutoMovieVector3[] {
    const axes: readonly IAxis[] = order.map(
      (axis: IAutoMoviePhysicalJointAxis["axis"]): IAxis => ({
        unit: unit(axis),
        turn: prepareTurn(axis),
      }),
    );
    return (values: readonly number[]): IAutoMovieVector3[] => {
      const result: IAutoMovieVector3[] = [];
      let q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
      for (let at: number = 0; at < axes.length; at++) {
        const axis: IAxis = axes[at]!;
        result.push(AutoMovieEngineQuaternion.rotateVector(q, axis.unit));
        q = AutoMovieEngineQuaternion.multiply(q, axis.turn(values[at]!));
      }
      return result;
    };
  }

  /**
   * What a chart reading needs of a joint: its free axes' ranges and its chart,
   * when it declares one (`IAutoMoviePhysicalJoint`).
   */
  export interface IJoint {
    /** The free axes and their ranges, radians. */
    axes: readonly IRange[];

    /** The chart's composition order; none for a joint without a chart. */
    order?: readonly IAutoMoviePhysicalJointAxis["axis"][];
  }

  /** A free axis and its range, radians. */
  export type IRange = Pick<
    IAutoMoviePhysicalJointAxis,
    "axis" | "minimum" | "maximum"
  >;

  /*
   * The angles of a rotation on the family its free trailing axes span, the
   * `locked` leading ones zero (`prepareNearest`).
   */
  function prepareLed(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
    locked: number,
  ): (rotation: IAutoMovieQuaternion) => number[] {
    const k: IAutoMoviePhysicalJointAxis["axis"] = order[2]!;
    const twist: (rest: IAutoMovieQuaternion) => number =
      k === "x"
        ? (rest): number => wrap(2 * Math.atan2(rest.x, rest.w))
        : k === "y"
          ? (rest): number => wrap(2 * Math.atan2(rest.y, rest.w))
          : (rest): number => wrap(2 * Math.atan2(rest.z, rest.w));
    if (locked !== 1)
      return (rotation: IAutoMovieQuaternion): number[] => [
        0,
        0,
        twist(rotation),
      ];
    const j: IAutoMoviePhysicalJointAxis["axis"] = order[1]!;
    const along: IAutoMovieVector3 = unit(k);
    const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      unit(j),
      along,
    );
    const turn: (angle: number) => IAutoMovieQuaternion = prepareTurn(j);
    return (rotation: IAutoMovieQuaternion): number[] => {
      const aimed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        along,
      );
      const swing: number = Math.atan2(
        AutoMovieEngineVector3.dot(aimed, side),
        AutoMovieEngineVector3.dot(aimed, along),
      );
      return [
        0,
        swing,
        twist(AutoMovieEngineQuaternion.multiply(turn(-swing), rotation)),
      ];
    };
  }

  /*
   * An angle wrapped into (-pi, pi].
   */
  function wrap(angle: number): number {
    const turn: number = 2 * Math.PI;
    const value: number = angle - turn * Math.round(angle / turn);
    return value <= -Math.PI ? value + turn : value;
  }

  /*
   * The rotation by an angle about a joint-frame axis.
   */
  function prepareTurn(
    axis: IAutoMoviePhysicalJointAxis["axis"],
  ): (angle: number) => IAutoMovieQuaternion {
    const x: boolean = axis === "x";
    const y: boolean = axis === "y";
    const z: boolean = axis === "z";
    return (angle: number): IAutoMovieQuaternion => {
      const half: number = angle / 2;
      const s: number = Math.sin(half);
      return {
        x: x ? s : 0,
        y: y ? s : 0,
        z: z ? s : 0,
        w: Math.cos(half),
      };
    };
  }

  /*
   * The order's axis indices; a repeated or missing axis throws.
   */
  function indices(
    order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  ): number[] {
    const result: number[] = order.map(
      (axis: IAutoMoviePhysicalJointAxis["axis"]): number =>
        axis === "x" ? 0 : axis === "y" ? 1 : 2,
    );
    if (result.length !== 3 || result.some((axis, index): boolean => result.indexOf(axis) !== index))
      throw new Error("A joint chart needs three distinct axes");
    return result;
  }

  /*
   * A unit quaternion's rotation matrix, row-major, rotating column vectors.
   */
  function matrix(q: IAutoMovieQuaternion): number[][] {
    const { x, y, z, w }: IAutoMovieQuaternion = q;
    return [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ];
  }

  /*
   * A joint-frame unit axis.
   */
  function unit(axis: IAutoMoviePhysicalJointAxis["axis"]): IAutoMovieVector3 {
    return axis === "x" ? UNIT_X : axis === "y" ? UNIT_Y : UNIT_Z;
  }

  /*
   * The joint-frame unit axes.
   */
  const UNIT_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const UNIT_Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const UNIT_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

  /*
   * One angle's range in the chart, zero for a locked axis.
   */
  interface IBound {
    free: boolean;
    low: number;
    high: number;
  }

  /*
   * One axis of a chart, its unit vector and its turn.
   */
  interface IAxis {
    unit: IAutoMovieVector3;
    turn: (angle: number) => IAutoMovieQuaternion;
  }
}
