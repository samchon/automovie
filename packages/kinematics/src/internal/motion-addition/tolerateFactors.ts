import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { frameSlots } from "../frame-adding/frameSlots";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { numberFrames } from "../frame-reading/numberFrames";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { lengthOf } from "../least-work/lengthOf";
import type { IAdditionWork } from "./IAdditionWork";
import { UNTOLD } from "./UNTOLD";
import { addLaws } from "./addLaws";
import { constantPieces } from "./constantPieces";
import { greatestSize } from "./greatestSize";
import { lawSize } from "./lawSize";
import { prepareTracks } from "./prepareTracks";
import { readAddition } from "./readAddition";

/**
 * Tell how far the factor of each addition that follows a measure may be wrong.
 *
 * Non-trailing additions are bounded in closed form from the greatest size of their law,
 * their scales and their target weights, without laying their curves. Trailing (`lag`)
 * additions keep the laid pass because their leader's movement decides their size.
 */
export function tolerateFactors(
  props: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows">,
): readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[] {
  const { staging, schedule: { seconds }, pieces, tolerance } = props;
  const greatest: ReadonlyMap<number, IAutoMovieRigFactor> = new Map(
    Array.from(props.additions).flatMap((number) => {
      const { statement } = staging.statements[number]!;
      return statement.type === "addition" && statement.follows !== undefined
        ? [
            [number, statement.follows.factors.reduce((most, row) => (Math.abs(row.factor) > Math.abs(most.factor) ? row : most))] as const,
          ]
        : [];
    }),
  );
  if (greatest.size === 0) return [];
  const following = Array.from(greatest, ([addition, { at }]) => ({
    addition,
    values: constantPieces(at, seconds[0]!, seconds[1]!),
  }));
  const trailing = new Set<number>();
  const { trackOf } = prepareTracks(pieces);
  const bounds = new Map<number, number>();
  for (const follow of following) {
    const { addition } = follow;
    const factor = Math.abs(greatest.get(addition)!.factor);
    if (!factor) continue;
    const { statement } = staging.statements[addition]!;
    if (statement.type === "addition" && statement.law.type === "lag") {
      trailing.add(addition);
      continue;
    }
    const work = readAddition({ ...props, follows: [follow] }, addition, trackOf, []);
    if (work === null) continue;
    restrictWork(work, closedBound(work));
  }

  if (trailing.size) {
    const additions = predecessors(props, trailing);
    const { parts, frames } = addLaws(
      { ...props, additions, follows: following },
      tolerance,
      undefined,
      (work, size) => {
        if (trailing.has(work.statement)) restrictWork(work, size);
      },
    ).value;
    const totals = new Map<string, number>();
    for (const { statement, body, coordinate, curve } of parts) {
      if (!trailing.has(statement)) continue;
      const key = `${statement} ${body} ${coordinate}`;
      const size = (totals.get(key) ?? 0) + greatestSize(curve);
      totals.set(key, size);
      restrict(statement, body, coordinate, size);
    }
    const identify = numberFrames();
    const sizes = new Map<string, { move: number; turn: number }>();
    const slots = new Map<number, ReturnType<typeof frameSlots>>();
    for (const { addition, target, move, turn } of frames) {
      if (!trailing.has(addition)) continue;
      const read = staging.statements[addition]!;
      if (read.statement.type !== "addition") continue;
      let slot = slots.get(addition);
      if (!slot) slots.set(addition, slot = frameSlots(read.statement.on));
      const key = `${addition} ${identify(read.frames[slot(target)]!)}`;
      const size = sizes.get(key) ?? { move: 0, turn: 0 };
      size.move += greatestLength(move);
      size.turn += greatestLength(turn);
      sizes.set(key, size);
      limit(addition, Math.abs(greatest.get(addition)!.factor) *
        Math.min(tolerance.distance / size.move, tolerance.angle / size.turn));
    }
  }
  return following.map(({ addition }) => ({ addition, factor: bounds.get(addition) ?? Infinity }));

  function limit(addition: number, allowed: number): void {
    bounds.set(addition, Math.min(bounds.get(addition) ?? Infinity, allowed));
  }

  // One factor changes every target of its addition at once.
  function restrictWork(work: IAdditionWork, bound: number): void {
    if (bound === 0) return;
    const addition = work.statement;
    const totals = new Map<string, number>();
    for (const { body, coordinate, weight } of work.uses) {
      const key = `${body} ${coordinate}`;
      const size = (totals.get(key) ?? 0) + Math.abs(weight) * bound;
      totals.set(key, size);
      restrict(addition, body, coordinate, size);
    }
    if (work.frames.length)
      limit(addition, frameLimit(props, work, bound, Math.abs(greatest.get(addition)!.factor)));
  }

  function restrict(addition: number, body: number, coordinate: number, size: number): void {
    if (!size) return;
    const asked = coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance) || UNTOLD * size;
    limit(addition, asked * Math.abs(greatest.get(addition)!.factor) / size);
  }
}

/** Only lagged laws and what changes their leaders need actual curves. */
function predecessors(
  { staging, additions }: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows">,
  trailing: ReadonlySet<number>,
): Int32Array {
  const writers = new Map<string, number[]>();
  const draws = new Map<number, number[]>();
  for (const number of additions) {
    const { statement, coordinates, bodies } = staging.statements[number]!;
    if (statement.type === "manner") {
      const body = bodies[0]!;
      const list = draws.get(body);
      if (list) list.push(number);
      else draws.set(body, [number]);
    } else if (statement.type === "addition") {
      const count = statement.on.filter(({ type }) => type === "coordinate").length;
      for (let i = 0; i < count; ++i) {
        const use = coordinates[i]!;
        for (const coordinate of use.coordinates) {
          const key = `${use.body} ${coordinate}`;
          const list = writers.get(key);
          if (list) list.push(number);
          else writers.set(key, [number]);
        }
      }
    }
  }
  const needed = new Set(trailing);
  for (const number of needed) {
    const { statement, coordinates } = staging.statements[number]!;
    if (statement.type !== "addition" || statement.law.type !== "lag") continue;
    const ahead = coordinates[statement.on.filter(({ type }) => type === "coordinate").length]!;
    for (const draw of draws.get(ahead.body) ?? []) needed.add(draw);
    draws.delete(ahead.body);
    for (const coordinate of ahead.coordinates) {
      const key = `${ahead.body} ${coordinate}`;
      for (const law of writers.get(key) ?? []) needed.add(law);
      writers.delete(key);
    }
  }
  return additions.filter((number) => needed.has(number));
}

/** Upper bound of a non-trailing addition's magnitude over its interval without laying cubics. */
function closedBound(work: IAdditionWork): number {
  const { addition: { law }, given, end, scales } = work;
  // A negative delay brings the start of a swing forward into its target's interval.
  if (
    law.type === "decay" &&
    work.addition.on.every(({ delay = 0 }) => (given as number) >= end - delay)
  ) return 0;
  if (law.type === "wave") {
    const periods = given as IAutoMovieStagedCurve;
    for (let piece: number = 0; piece < periods.times.length - 1; ++piece) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        periods.coefficients,
        4 * piece,
        0,
        periods.times[piece + 1]! - periods.times[piece]!,
      );
      if (range.least <= 0) return 0;
    }
  }
  // A delayed target holds the initial value until its delay has passed.
  // Only a wholly held wave needs the value of its phases here.
  let base: number = lawSize(work, []);
  if (work.addition.on.every(({ delay = 0 }) => delay >= end - work.begin)) {
    if (law.type === "keys") base = Math.abs((given as IAutoMovieStagedCurve).coefficients[0]!);
    if (law.type === "wave") {
      let first: number = 0;
      for (const [index, sine] of law.sines.entries()) {
        const phase = sine.phase + (index + 1) * (law.phase ?? 0);
        first += sine.amplitude * AutoMovieGeometryMath.sin(2 * Math.PI * (phase - Math.floor(phase)));
      }
      base = Math.abs(first);
    }
  }
  if (base === 0) return 0;
  let scaled: number = base;
  for (const scale of scales) {
    scaled *= greatestSize(scale);
    if (scaled === 0) return 0;
  }
  return scaled;
}

const FRAME_MOTION_PASSES = {
  sweepTree: AutoMovieKinematicsTreeSweep.sweep,
  placeFrames: AutoMovieKinematicsFrameReading.place,
  prepareSurfaces: <T>(stage: T): T => stage,
};

/** Add the worst displacements of all targets that move the same frame. */
function frameLimit(
  props: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows">,
  work: IAdditionWork,
  bound: number,
  factor: number,
): number {
  if (!work.frames.length) return Infinity;
  const { staging, schedule, pieces, tolerance } = props;
  const { frames } = staging.statements[work.statement]!;
  const { law, on } = work.addition;
  const slot = frameSlots(on);
  const identify = numberFrames();
  const sizes = new Map<number, { move: number; turn: number }>();
  let limit = Infinity;
  for (const target of work.frames) {
    const stated = on[target]!;
    if (stated.type !== "frame") continue;
    const at = slot(target);
    const frame = frames[at]!;
    const key = identify(frame);
    const size = sizes.get(key) ?? { move: 0, turn: 0 };
    sizes.set(key, size);
    let linear: ArrayLike<number> | undefined;
    let angular: ArrayLike<number> | undefined;
    if (law.type === "decay" && law.start === "motion") {
      const result = frameMotion({
        staging, schedule,
        passes: FRAME_MOTION_PASSES,
      }, pieces, [frame, frames[at + 1]!], work.given as number, "left");
      if (!result.success) return 0;
      const moving = result.value[0]!;
      const axes = result.value[1]!;
      linear = relativeMotion(axes, moving).place.rates;
      const turn = Q.rotateVector(
        Q.inverse(axes.at.rotation),
        V.subtract(moving.velocity.angular, axes.velocity.angular),
      );
      angular = [turn.x, turn.y, turn.z];
    }
    if (stated.move) size.move += vectorLength(stated.move, linear) * bound;
    if (stated.turn) size.turn += vectorLength(stated.turn, angular) * bound;
    if (size.move > 0) limit = Math.min(limit, tolerance.distance * factor / size.move);
    if (size.turn > 0) limit = Math.min(limit, tolerance.angle * factor / size.turn);
  }
  return limit;
}

function vectorLength({ x, y, z }: IAutoMovieVector3, rates?: ArrayLike<number>): number {
  return AutoMovieGeometryMath.hypot(x * (rates?.[0] ?? 1), y * (rates?.[1] ?? 1), z * (rates?.[2] ?? 1));
}

/** The greatest length of a curve of three numbers that keeps to one line through 0. */
function greatestLength(
  { times, coefficients }: IAutoMovieStagedCurve,
): number {
  const most: number[] = [0, 0, 0];
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    for (let axis: number = 0; axis < 3; ++axis) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * (3 * piece + axis),
        0,
        times[piece + 1]! - times[piece]!,
      );
      most[axis] = Math.max(most[axis]!, -range.least, range.greatest);
    }
  return lengthOf(most);
}
