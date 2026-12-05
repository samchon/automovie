import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanInteractionMesh,
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_BODY_FIT_TOLERANCE } from "../body-fit/HUMAN_BODY_FIT_TOLERANCE";
import type { HumanInteractionMeshLaplacianRow } from "./HumanInteractionMeshLaplacianRow";
import { HumanInteractionMeshStep } from "./HumanInteractionMeshStep";
import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import { humanInteractionMeshLaplacianRows } from "./humanInteractionMeshLaplacianRows";
import { humanInteractionMeshShape } from "./humanInteractionMeshShape";
import { humanInteractionMeshSideRecord } from "./humanInteractionMeshSideRecord";
import { prepareBalanceHumanInteractionMeshStep } from "./prepareBalanceHumanInteractionMeshStep";
import { prepareHumanInteractionMeshSideGradient } from "./prepareHumanInteractionMeshSideGradient";
import { prepareHumanInteractionMeshSideLimit } from "./prepareHumanInteractionMeshSideLimit";
import { prepareHumanInteractionMeshSideValue } from "./prepareHumanInteractionMeshSideValue";

/**
 * Adapt a key pose.
 *
 * @param props The key pose's points, the target bones and contacts, and the
 *   start.
 * @returns The adapted points and the mesh.
 * @throws When fewer than four points are given, an index is out of range, a
 *   bone's length is not positive, or the solve cannot meet the bones and
 *   contacts while preserving the recorded sides.
 */
export function humanInteractionMeshAdapt(
  props: IAutoMovieMotionHumanInteractionMesh.IProps,
): IAutoMovieMotionHumanInteractionMesh.IResult {
  const n: number = props.reference.length;
  if (n < 4) throw new Error("An interaction mesh needs at least four points");
  function inside(index: number): boolean {
    return index >= 0 && index < n;
  }
  for (const bone of props.bones)
    if (bone.length <= 0 || !inside(bone.from) || !inside(bone.to))
      throw new Error(
        `A bone ${bone.from}-${bone.to} needs two points and a positive length`,
      );
  for (const contact of props.contacts)
    if (!inside(contact.a) || !inside(contact.b))
      throw new Error(`A contact ${contact.a}-${contact.b} needs two points`);
  for (const anchor of props.anchors ?? [])
    if (!inside(anchor.index))
      throw new Error(`An anchor ${anchor.index} needs a point in the mesh`);
  const mesh: IAutoMovieTetrahedralizedMesh =
    props.mesh ?? AutoMovieEngineMath.tetrahedralizeDelaunay(props.reference);
  const neighbours: number[][] = AutoMovieEngineMath.delaunayNeighbours(
    mesh,
    n,
  );
  const extent: number = Math.max(
    ...props.reference.map((p: IAutoMovieVector3): number =>
      Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)),
    ),
    Number.MIN_VALUE,
  );
  const accuracy: number = HUMAN_BODY_FIT_TOLERANCE;
  const contactOffsets: number[][] = props.contacts.map(offset);
  const anchors: IAnchorAxis[] = [];
  // Drake InverseKinematics::AddPositionConstraint with equal world bounds.
  // https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/multibody/inverse_kinematics/inverse_kinematics.cc#L75-L84
  for (const { index, point } of props.anchors ?? []) {
    anchors.push({ index: [3 * index], target: point.x });
    anchors.push({ index: [3 * index + 1], target: point.y });
    anchors.push({ index: [3 * index + 2], target: point.z });
  }

  const rows: HumanInteractionMeshLaplacianRow[] =
    humanInteractionMeshLaplacianRows(props.reference, neighbours, props.bones);
  const reference: Float64Array = flat(props.reference);
  const sides: IHumanInteractionMeshSideSide[] = humanInteractionMeshSideRecord(
    mesh,
    props.reference,
    extent,
    accuracy,
  );
  const sideLimit: ReturnType<typeof prepareHumanInteractionMeshSideLimit> =
    prepareHumanInteractionMeshSideLimit(sides);
  const baseStiffness: number = Math.max(
    Number.EPSILON,
    rows.reduce(
      (sum: number, row: HumanInteractionMeshLaplacianRow): number =>
        sum + row.reduce((s: number, entry): number => s + entry.value ** 2, 0),
      0,
    ) / n,
  );

  // Cartesian components share each immutable Laplacian row. Only their
  // residuals change while the deformation is solved.
  const laplace: ILaplace[] = rows.flatMap(
    (row: HumanInteractionMeshLaplacianRow): ILaplace[] =>
      AXES.map((axis: number): ILaplace => {
        const index: number[] = row.map(
          (entry): number => 3 * entry.point + axis,
        );
        const coef: number[] = row.map((entry): number => entry.value);
        const read: ILaplace["read"] = prepareCoordinate(index, coef);
        return { index, coef, read, goal: read(reference) };
      }),
  );
  const evaluate: Evaluate = prepareEvaluate(
    laplace,
    props.bones.map(prepareBone),
    props.contacts.flatMap(
      (
        contact: IAutoMovieMotionHumanInteractionMesh.IContact,
        i: number,
      ): IContactAxis[] =>
        AXES.map((axis: number): IContactAxis => {
          const a: number = 3 * contact.a + axis;
          const b: number = 3 * contact.b + axis;
          return { a, b, offset: contactOffsets[i]![axis]!, index: [a, b] };
        }),
    ),
    anchors,
    sides,
    NEAR * extent,
  );
  const points: ReturnType<typeof preparePoints> = preparePoints(n);
  function feasible(at: IEvaluation): boolean {
    return at.worst <= accuracy && at.flipped === 0;
  }
  const original: IEvaluation = evaluate.energy(
    reference,
    baseStiffness,
    baseStiffness,
    [],
  );
  if (feasible(original))
    return {
      points: props.reference.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
      ),
      mesh,
    };

  // Starting from the authored geometric guess where its sides allow,
  // tighten the equality penalty between converged sparse local solves.
  // The barrier coefficient stays fixed throughout each line search.
  let x: Float64Array = reference;
  let current: IEvaluation = original;
  if (props.start !== undefined) {
    const guess: Float64Array = flat(props.start);
    const observed: IEvaluation = evaluate.energy(
      guess,
      baseStiffness,
      baseStiffness,
      [],
    );
    if (observed.flipped === 0) {
      x = guess;
      current = observed;
    }
  }
  if (props.bones.length === 0 || props.start === undefined) {
    const direct: Float64Array | undefined = humanInteractionMeshShape(
      props.bones,
      props.contacts,
      reference,
    );
    if (direct !== undefined) {
      const displacement: Float64Array = direct.map(
        (coordinate: number, i: number): number => coordinate - x[i]!,
      );
      const safe: number = sideLimit(x, displacement);
      const candidate: Float64Array =
        safe === 1
          ? direct
          : x.map(
              (v: number, i: number): number => v + safe * displacement[i]!,
            );
      const observed: IEvaluation = evaluate.energy(
        candidate,
        baseStiffness,
        baseStiffness,
        [],
      );
      if (feasible(observed)) return { points: points(candidate), mesh };
      if (
        props.start === undefined &&
        observed.flipped === 0 &&
        observed.worst < current.worst
      ) {
        x = candidate;
        current = observed;
      }
    }
  }
  const lowerBarrier: number = stiffnessFloor(baseStiffness, extent, accuracy);
  const upperBarrier: number = STIFFNESS_LIMIT * lowerBarrier;
  let stiffness: number = lowerBarrier;
  // Start halfway between the Laplacian scale and the penalty whose
  // quadratic energy gives the whole extent the target accuracy.
  let penalty: number = baseStiffness * (extent / accuracy);
  const largest: number = baseStiffness * (extent / accuracy) ** 2;
  const limit: number = Math.sqrt(Number.EPSILON) * extent;
  const balance: ReturnType<typeof prepareBalanceHumanInteractionMeshStep> =
    prepareBalanceHumanInteractionMeshStep(x.length);
  // The loop gate reads only feasibility, independent of either
  // stiffness. Its first model evaluates the energy with its own weights.
  for (let round: number = 0; round < x.length && !feasible(current); round++) {
    const { evaluation, terms, near }: IModel = evaluate.model(
      x,
      penalty,
      round === 0 ? 1 : stiffness,
    );
    current = evaluation;
    if (round === 0) {
      const constraints: number =
        laplace.length +
        props.bones.length +
        3 * props.contacts.length +
        anchors.length;
      stiffness = Math.min(
        upperBarrier,
        Math.max(
          lowerBarrier,
          balance(terms, constraints),
        ),
      );
      for (let i: number = constraints; i < terms.length; i++) {
        terms[i]!.slope *= stiffness;
        terms[i]!.curvature *= stiffness;
      }
      current.energy += (stiffness - 1) * current.barrier;
    }
    const displacement: Float64Array = HumanInteractionMeshStep(
      x.length,
      terms,
      baseStiffness,
    );
    const magnitude: number = displacement.reduce(
      (maximum: number, value: number): number =>
        Math.max(maximum, Math.abs(value)),
      0,
    );
    let fraction: number = sideLimit(x, displacement);
    let moved: boolean = false;
    while (fraction * magnitude > limit) {
      const candidate: Float64Array = Float64Array.from(
        x,
        (value: number, i: number): number =>
          value + fraction * displacement[i]!,
      );
      const result: IEvaluation = evaluate.energy(
        candidate,
        penalty,
        stiffness,
        near,
      );
      if (result.energy < current.energy || feasible(result)) {
        if (result.closing) stiffness = Math.min(upperBarrier, 2 * stiffness);
        const settled: boolean =
          Math.abs(result.worst - current.worst) <= limit;
        x = candidate;
        current = result;
        moved = true;
        if (settled && penalty < largest)
          penalty = Math.min(largest, penalty * PENALTY_GROWTH);
        break;
      }
      // Li et al. §4.4's line search halves the fraction after each trial.
      fraction /= 2;
    }
    if (!moved) {
      if (penalty >= largest) break;
      penalty = Math.min(largest, penalty * PENALTY_GROWTH);
    }
  }
  if (!feasible(current))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "pose",
      value: { residual: current.worst, inverted: current.flipped },
      reason: `the interaction mesh could not fit the contacts, anchors and bone lengths (${current.worst} m residual, ${current.flipped} inverted tetrahedra)`,
      fix: "bring the key pose closer to the requested contacts and anchors",
    });
  return { points: points(x), mesh };
}

/**
 * The deformation's two readers.
 *
 * @param laplace The Laplacian rows.
 * @param bones The bones.
 * @param contacts Each contact's axes.
 * @param anchors Each fixed point's axes.
 * @param sides The recorded sides.
 * @param nearBelow The altitude below which a side is near its barrier.
 * @returns The energy reader and the model reader at a deformation.
 */
function prepareEvaluate(
  laplace: readonly ILaplace[],
  bones: readonly IBone[],
  contacts: readonly IContactAxis[],
  anchors: readonly IAnchorAxis[],
  sides: readonly IHumanInteractionMeshSideSide[],
  nearBelow: number,
): Evaluate {
  const values: readonly ReturnType<
    typeof prepareHumanInteractionMeshSideValue
  >[] = sides.map(
    (
      side: IHumanInteractionMeshSideSide,
    ): ReturnType<typeof prepareHumanInteractionMeshSideValue> =>
      prepareHumanInteractionMeshSideValue(side),
  );
  const gradients: readonly ReturnType<
    typeof prepareHumanInteractionMeshSideGradient
  >[] = sides.map(
    (
      side: IHumanInteractionMeshSideSide,
    ): ReturnType<typeof prepareHumanInteractionMeshSideGradient> =>
      prepareHumanInteractionMeshSideGradient(side),
  );
  return {
    energy: (
      x: Float64Array,
      penalty: number,
      stiffness: number,
      near: readonly (number | undefined)[],
    ): IEvaluation => {
      let energy: number = 0;
      let barrier: number = 0;
      let worst: number = 0;
      for (const { read, goal } of laplace) {
        const residual: number = read(x) - goal;
        energy += (residual * residual) / 2;
      }
      for (const bone of bones) {
        const { miss }: IBoneRead = bone.read(x);
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      for (const { a, b, offset } of contacts) {
        const miss: number = x[a]! - x[b]! - offset;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      for (const { index, target } of anchors) {
        const miss: number = x[index[0]]! - target;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
      }
      let flipped: number = 0;
      let closing: boolean = false;
      for (const [place, side] of sides.entries()) {
        const altitude: number = values[place]!(x);
        if (altitude < nearBelow && altitude < (near[place] ?? -Infinity))
          closing = true;
        if (altitude <= 0) ++flipped;
        else if (altitude < side.activation) {
          const log: number = Math.log(altitude / side.activation);
          const gap: number = altitude - side.activation;
          barrier -= gap * gap * log;
        }
      }
      return {
        energy: flipped === 0 ? energy + stiffness * barrier : Infinity,
        barrier,
        worst,
        flipped,
        closing,
      };
    },
    model: (x: Float64Array, penalty: number, stiffness: number): IModel => {
      let energy: number = 0;
      let barrier: number = 0;
      let worst: number = 0;
      const terms: IHumanInteractionMeshStepRow[] = [];
      for (const { read, goal, index, coef } of laplace) {
        const residual: number = read(x) - goal;
        energy += (residual * residual) / 2;
        terms.push({ index, coef, slope: residual, curvature: 1 });
      }
      for (const bone of bones) {
        const { dx, dy, dz, length, miss }: IBoneRead = bone.read(x);
        worst = Math.max(worst, Math.abs(miss));
        const unit: readonly number[] =
          length > 0 ? [dx / length, dy / length, dz / length] : [0, 1, 0];
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index: bone.index,
          coef: [unit[0]!, unit[1]!, unit[2]!, -unit[0]!, -unit[1]!, -unit[2]!],
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      for (const { a, b, offset, index } of contacts) {
        const miss: number = x[a]! - x[b]! - offset;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index,
          coef: CONTACT,
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      for (const { index, target } of anchors) {
        const miss: number = x[index[0]]! - target;
        worst = Math.max(worst, Math.abs(miss));
        energy += (penalty * miss * miss) / 2;
        terms.push({
          index,
          coef: ANCHOR,
          slope: penalty * miss,
          curvature: penalty,
        });
      }
      let flipped: number = 0;
      const near: (number | undefined)[] = [];
      for (const [place, side] of sides.entries()) {
        const altitude: number = values[place]!(x);
        if (altitude < nearBelow) near[place] = altitude;
        if (altitude <= 0) ++flipped;
        else if (altitude < side.activation) {
          const log: number = Math.log(altitude / side.activation);
          const gap: number = altitude - side.activation;
          barrier -= gap * gap * log;

          // The positive term of the barrier's projected Hessian is the
          // rank-one curvature along the altitude's exact gradient.
          const ratio: number = gap / altitude;
          terms.push({
            ...gradients[place]!(x),
            slope: -stiffness * gap * (2 * log + ratio),
            curvature: stiffness * (-2 * log - 4 * ratio + ratio * ratio),
          });
        }
      }
      return {
        evaluation: {
          energy: flipped === 0 ? energy + stiffness * barrier : Infinity,
          barrier,
          worst,
          flipped,
          closing: false,
        },
        terms,
        near,
      };
    },
  };
}

/**
 * A bone's places in the coordinates, and its reader.
 */
function prepareBone(
  bone: IAutoMovieMotionHumanInteractionMesh.IProps["bones"][number],
): IBone {
  const first: number = 3 * bone.from;
  const second: number = 3 * bone.to;
  return {
    index: [first, first + 1, first + 2, second, second + 1, second + 2],
    read: (x: Float64Array): IBoneRead => {
      const dx: number = x[first]! - x[second]!;
      const dy: number = x[first + 1]! - x[second + 1]!;
      const dz: number = x[first + 2]! - x[second + 2]!;
      const length: number = Math.hypot(dx, dy, dz);
      return { dx, dy, dz, length, miss: length - bone.length };
    },
  };
}

/**
 * The solved Cartesian points, indexed as in the reference.
 *
 * @param n How many.
 * @returns The reader of the points from the coordinates.
 */
function preparePoints(n: number): (x: Float64Array) => IAutoMovieVector3[] {
  return (x: Float64Array): IAutoMovieVector3[] =>
    Array.from(
      { length: n },
      (_: unknown, i: number): IAutoMovieVector3 => ({
        x: x[3 * i]!,
        y: x[3 * i + 1]!,
        z: x[3 * i + 2]!,
      }),
    );
}

/**
 * Cartesian coordinates within each mesh point.
 */
const AXES: readonly number[] = [0, 1, 2];

/**
 * Tightening factor for the equality penalty from Byrd, Nocedal and Waltz's
 * steered penalty schedule.
 */
const PENALTY_GROWTH: number = 10;

/**
 * Gap below which the adaptive barrier responds to conditioning (Li et al.
 * 2020 technical supplement §6).
 */
const NEAR: number = 1e-9;

/**
 * Maximum barrier stiffness relative to its starting scale (Li et al. 2020
 * technical supplement §6).
 */
const STIFFNESS_LIMIT: number = 100;

/**
 * The characteristic clearance of the conditioning measurement and its
 * curvature multiplier (Li et al. 2020 technical supplement §6).
 */
const CONDITIONING_DISTANCE: number = 1e-8;

const CONDITIONING_CURVATURE: number = 1e11;

/**
 * The IPC conditioning scale, using the deformation diagonal in place of
 * lumped nodal mass.
 */
function stiffnessFloor(
  background: number,
  extent: number,
  activation: number,
): number {
  const distance: number = Math.min(
    activation / 2,
    CONDITIONING_DISTANCE * extent,
  );
  const ratio: number = (distance - activation) / distance;
  const curvature: number =
    -2 * Math.log(distance / activation) - 4 * ratio + ratio * ratio;
  // Our signed altitude already has a unit derivative at the reference
  // face with the largest double area. IPC's squared distance needs the
  // extra derivative factor at this point.
  return (CONDITIONING_CURVATURE * background) / curvature;
}

/**
 * The relative derivative of a contact's two coordinates.
 */
const CONTACT: readonly number[] = [1, -1];

/** The derivative of one fixed coordinate. */
const ANCHOR: readonly number[] = [1];

/**
 * The readers at a deformation: its energy, against the sides near at the last
 * model; and its model, with the sides near then.
 */
interface Evaluate {
  energy: (
    x: Float64Array,
    penalty: number,
    stiffness: number,
    near: readonly (number | undefined)[],
  ) => IEvaluation;
  model: (x: Float64Array, penalty: number, stiffness: number) => IModel;
}

/**
 * A deformation's evaluation with its model's rows.
 */
interface IModel {
  evaluation: IEvaluation;
  terms: IHumanInteractionMeshStepRow[];

  /**
   * Each near side's altitude, at the side's own place.
   */
  near: readonly (number | undefined)[];
}

/**
 * A bone's coordinates and its reader.
 */
interface IBone {
  index: readonly number[];
  read: (x: Float64Array) => IBoneRead;
}

/**
 * A bone's difference, its length and how far the length misses its own.
 */
interface IBoneRead {
  dx: number;
  dy: number;
  dz: number;
  length: number;
  miss: number;
}

/**
 * One axis of a contact.
 */
interface IContactAxis {
  a: number;
  b: number;
  offset: number;
  index: readonly number[];
}

/** One fixed Cartesian coordinate. */
interface IAnchorAxis {
  index: readonly [number];
  target: number;
}

/**
 * One unchanged Cartesian Laplacian row and its reference coordinate.
 */
interface ILaplace {
  /**
   * Which global coordinates the row reads.
   */
  index: readonly number[];

  /**
   * Linear coefficients in those coordinates.
   */
  coef: readonly number[];

  /**
   * The reader of the row's coordinate.
   */
  read: (x: Float64Array) => number;

  /**
   * Reference differential coordinate, metres.
   */
  goal: number;
}

/**
 * Merit, exact feasibility and contraction of previously near sides.
 */
interface IEvaluation {
  /**
   * Laplacian deformation, equality penalty and active barrier energy.
   */
  energy: number;

  /**
   * The energy of the active barrier before applying its stiffness.
   */
  barrier: number;

  /**
   * The worst bone or contact residual in metres.
   */
  worst: number;

  /**
   * Number of elements that lost positive orientation.
   */
  flipped: number;

  /**
   * Whether a side already near its barrier moved closer during this trial.
   */
  closing: boolean;
}

/**
 * A sparse linear coordinate.
 *
 * @param index Which coordinates it reads.
 * @param coef Their coefficients.
 * @returns The reader of the coordinate's value.
 */
function prepareCoordinate(
  index: readonly number[],
  coef: readonly number[],
): (x: Float64Array) => number {
  return (x: Float64Array): number => {
    let value: number = 0;
    for (const [i, c] of index.entries()) value += coef[i]! * x[c]!;
    return value;
  };
}

/**
 * Points as one array, x then y then z by point.
 */
function flat(points: readonly IAutoMovieVector3[]): Float64Array {
  return Float64Array.from(
    points.flatMap((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]),
  );
}

/**
 * A contact's world-metre relative offset.
 */
function offset(c: IAutoMovieMotionHumanInteractionMesh.IContact): number[] {
  return [c.offset?.x ?? 0, c.offset?.y ?? 0, c.offset?.z ?? 0];
}
