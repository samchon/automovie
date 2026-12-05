import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../collider-placement/bounds/HumanColliderBound";
import { prepareHumanGroupCurveRate } from "./prepareHumanGroupCurveRate";
import { prepareReadPreparedComponent } from "../prepared-track-sampling/prepareReadPreparedComponent";

/**
 * Bound posed material travel from an unweighted world-axis turn and direct
 * clinical joint writers. Each pivot's rate acts only on material below it in
 * the rig. The contact normal bound sums angular travel independently of the
 * levers.
 */
export function prepareHumanGroupArticulation(
  body: IAutoMovieMotionHumanBody,
  turn: IAutoMovieMotionHumanPreparedCurve | undefined,
  joints: readonly IAutoMovieMotionHumanPreparedJoint[],
  sites: readonly Pick<IAutoMovieHumanoidSurfaces.IFrame, "bone" | "point">[],
): IArticulation | IArticulationRefusal {
  let turnRate: IAngularWriter["curve"] | undefined;
  if (turn !== undefined) {
    const count: number = turn.times.length - 1;
    if (
      turn.width !== 4 ||
      count < 1 ||
      turn.origins?.length !== 4 * count ||
      turn.coefficients.length !== 3 * (turn.degree + 1) * count ||
      !turn.times.slice(1).every((end, i): boolean => {
        const span: number = end - turn.times[i]!;
        return 0 < span && span < Infinity;
      })
    )
      return { success: false, reason: "the group turn needs ordered, nonempty quaternion cells" };
    turnRate = prepareHumanGroupCurveRate(turn);
    if (!pureAxis(turn, 1) && !pureAxis(turn, 2)) {
      const reason: string | undefined = turnRefusal(
        turn,
        turnRate,
        turn.origins,
      );
      if (reason !== undefined) return { success: false, reason };
    }
  }

  const levers: Map<AutoMovieHumanoidBone, number> = new Map();
  let rootLever: number = 0;
  for (const { bone, offset, shapes } of body.colliders.segments) {
    for (const shape of shapes) {
      const { centre, radius } = HumanColliderBound(shape);
      const extent: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        upper(radius),
        [1, 1, 1],
        [length(offset), length(shape.transform.position), length(centre)],
      );
      if (extent === undefined || !include(bone as AutoMovieHumanoidBone, extent)) return RIG_REFUSAL;
    }
  }
  for (const { bone, point } of sites)
    if (!include(bone, length(point))) return RIG_REFUSAL;

  const rates: IAngularWriter[] = joints.map(
    ({ bone, angles }): IAngularWriter => ({
      curve: prepareHumanGroupCurveRate(angles),
      scale: RADIANS_PER_DEGREE,
      lever: levers.get(bone) ?? 0,
    }),
  );
  if (turnRate !== undefined)
    rates.push({ curve: turnRate, scale: 1, lever: rootLever });
  return {
    success: true,
    keys: rates.flatMap(({ curve }) => curve.keys),
    speed(window): ISpeed | undefined {
      const values: number[] = [];
      for (const { curve, scale } of rates) {
        const rate: number | undefined = curve.rate(window);
        if (rate === undefined) return undefined;
        const radians: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
          0,
          [rate],
          [scale],
        );
        if (radians === undefined) return undefined;
        values.push(radians);
      }
      const distance: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        0,
        values,
        rates.map(({ lever }) => lever),
      );
      const angle: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        0,
        values,
        rates.map(() => 1),
      );
      return distance === undefined || angle === undefined
        ? undefined
        : { distance, angle };
    },
  };

  function include(bone: AutoMovieHumanoidBone, extent: number): boolean {
    let next: AutoMovieHumanoidBone | null = bone;
    let lever: number = extent;
    while (next !== null) {
      const record: IAutoMovieBone | undefined = body.bones[AutoMovieEngineBoneIndex[next]];
      if (record === undefined) return false;
      levers.set(next, Math.max(levers.get(next) ?? 0, lever));
      const raised: number | undefined = AutoMovieEngineMotionBound.chainSpeed(
        lever,
        [1],
        [length(record.rest.translation)],
      );
      if (raised === undefined) return false;
      lever = raised;
      next = record.parent;
    }
    rootLever = Math.max(rootLever, lever);
    return true;
  }
}

/** A placed curve's quaternion origins and rotation vectors share one axis. */
function pureAxis(
  curve: IAutoMovieMotionHumanPreparedCurve,
  axis: WorldAxis,
): boolean {
  const stride: number = curve.degree + 1;
  return (
    curve.origins !== undefined &&
    curve.origins.every(
      (value, index) => index % 4 === axis || index % 4 === 3 || value === 0,
    ) &&
    curve.coefficients.every(
      (value, index) => Math.floor(index / stride) % 3 === axis || value === 0,
    )
  );
}

/** Read the sole axis used by a cell's origin and polynomial. */
function cellAxis(
  curve: IAutoMovieMotionHumanPreparedCurve,
  origins: readonly number[],
  cell: number,
): CellAxis {
  const stride: number = curve.degree + 1;
  let found: CellAxis = "neutral";
  for (const axis of WORLD_AXES) {
    const first: number = (3 * cell + axis) * stride;
    if (
      origins[4 * cell + axis] === 0 &&
      curve.coefficients.slice(first, first + stride).every((value) => value === 0)
    )
      continue;
    if (found !== "neutral") return "mixed";
    found = axis;
  }
  return found;
}

/**
 * Each cell follows one world axis on the admitted Y-X-Z branch. At a key
 * the display selects the next origin and polynomial. At an axis change,
 * the placed rotations must both be neutral and the body must be at rest.
 */
function turnRefusal(
  curve: IAutoMovieMotionHumanPreparedCurve,
  rates: IAngularWriter["curve"],
  origins: readonly number[],
): string | undefined {
  const { times, coefficients, degree } = curve;
  const axes: readonly CellAxis[] = times.slice(0, -1).map((_, cell) =>
    cellAxis(curve, origins, cell),
  );
  const read: readonly ((cell: number, time: number) => number)[] = WORLD_AXES.map(
    (axis) => prepareReadPreparedComponent(curve, axis),
  );
  const multiple: boolean = axes.length > 1;
  let axis: WorldAxis = axes.find((value) => value !== "mixed" && value !== "neutral") ?? 0;
  let prior: ITurnKey | undefined;
  let changed: boolean = false;
  for (const [cell, cellKind] of axes.entries()) {
    if (cellKind === "mixed")
      return "the group turn needs a single world axis in each cell";
    const next: WorldAxis = cellKind === "neutral" ? axis : cellKind;
    const start: number = times[cell]!;
    const end: number = times[cell + 1]!;
    const span: number = end - start;
    const first: number = (3 * cell + next) * (degree + 1);
    const component: number = origins[4 * cell + next]!;
    const w: number = origins[4 * cell + 3]!;
    const initial: number = coefficients[first]!;
    if (!sameKey(Math.hypot(component, w), 1))
      return "the group turn needs a unit quaternion at each cell origin";
    if (next === 0) {
      const speed: number | undefined = rates.rate({ start, end });
      // atan(u) <= u for u >= 0. The full interval stays clear of gimbal lock.
      const excursion: number | undefined = w === 0 || speed === undefined
        ? undefined
        : AutoMovieEngineMotionBound.chainSpeed(
            upper(2 * Math.abs(component / w)),
            [1, speed],
            [Math.abs(initial), upper(span)],
          );
      if (excursion === undefined || excursion > Math.PI / 4)
        return "the group needs each pitch interval bounded within 45 degrees of neutral";
    }

    const origin: IAutoMovieQuaternion = {
      x: origins[4 * cell]!,
      y: origins[4 * cell + 1]!,
      z: origins[4 * cell + 2]!,
      w,
    };
    const originAngle: number = 2 * Math.atan2(w < 0 ? -component : component, Math.abs(w));
    const startRate: number = degree === 0 ? 0 : coefficients[first + 1]!;
    if (prior !== undefined && axis !== next) {
      if (changed) return "the group turn can change world axis only once";
      if (!isNeutral(prior.origin, axis, prior.value) || !isNeutral(origin, next, initial))
        return "the group turn needs a shared neutral orientation at its axis change";
      if (prior.rate !== 0 || startRate !== 0)
        return "the group turn needs zero angular rate at its axis change";
      changed = true;
    } else {
      if (prior !== undefined && !sameKey(prior.angle, originAngle + initial))
        return "the group turn orientation is discontinuous at a cell seam";
      if (multiple && !sameKey(prior?.rate ?? 0, startRate))
        return "the group turn angular rate is discontinuous at a cell seam or held end";
    }
    const value: number = read[next]!(cell, end);
    let rate: number = 0;
    for (let power: number = degree; power > 0; --power)
      rate = rate * span + power * coefficients[first + power]!;
    prior = { origin, value, angle: originAngle + value, rate };
    axis = next;
  }
  if (multiple && prior !== undefined && !sameKey(prior.rate, 0))
    return "the group turn angular rate is discontinuous at a held end";
  return undefined;
}

/** The displayed quaternion is neutral with either sign. */
function isNeutral(origin: IAutoMovieQuaternion, axis: WorldAxis, value: number): boolean {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    origin,
    AutoMovieEnginePhysicalRotationVector.exp({
      x: axis === 0 ? value : 0,
      y: axis === 1 ? value : 0,
      z: axis === 2 ? value : 0,
    }),
  );
  return rotation.x === 0 && rotation.y === 0 && rotation.z === 0;
}

/** Allow only arithmetic roundoff when comparing one-sided key data. */
function sameKey(a: number, b: number): boolean {
  return Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b)) <= 64 * Number.EPSILON;
}

/** The sum of absolute components bounds the Euclidean lever length above. */
function length({ x, y, z }: IAutoMovieVector3): number {
  return upper(upper(Math.abs(x) + Math.abs(y)) + Math.abs(z));
}

function upper(value: number): number {
  return value === 0 ? 0 : AutoMovieEngineMath.adjacentFloat64(value, true);
}

const RADIANS_PER_DEGREE: number = upper(Math.PI / 180);
const WORLD_AXES: readonly WorldAxis[] = [0, 1, 2];
const RIG_REFUSAL: IArticulationRefusal = {
  success: false,
  reason: "the group rig has no material travel bound",
};

type WorldAxis = 0 | 1 | 2;
type CellAxis = WorldAxis | "neutral" | "mixed";

interface ITurnKey {
  origin: IAutoMovieQuaternion;
  value: number;
  angle: number;
  rate: number;
}

interface IArticulation {
  success: true;
  keys: readonly number[];
  speed: (window: IAutoMovieMotionInterval) => ISpeed | undefined;
}

interface IArticulationRefusal {
  success: false;
  reason: string;
}

interface ISpeed {
  distance: number;
  angle: number;
}

interface IAngularWriter {
  curve: ReturnType<typeof prepareHumanGroupCurveRate>;
  scale: number;
  lever: number;
}
