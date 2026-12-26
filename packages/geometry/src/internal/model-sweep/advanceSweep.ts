import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import type { poseModel } from "../model-runtime/poseModel";
import { posedPartSolids } from "../model-runtime/posedPartSolids";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import { rotateVector } from "../rotation/quaternion";
import {
  add,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ISweepMeeting } from "./ISweepMeeting";
import type { ISweepMoment } from "./ISweepMoment";
import type { ISweepPair } from "./ISweepPair";
import { SWEEP_GAP } from "./SWEEP_GAP";

/**
 * Find the first contact of any solids on any chain of joints.
 *
 * At each step the certified gap of a pair is divided by the fastest that the joints can
 * close it, and nothing can touch before that. The speed counts each slide along the
 * direction of the gap, and each turn at the farthest point that it carries.
 *
 * @reference Mirtich, Impulse-based Dynamic Simulation of Rigid Body Systems, 1996:
 *   conservative advancement
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): conservative advancement, the method alone
 * @param moments The moments between which every coordinate runs straight.
 * @param pairs The pairs in the order in which simultaneous contacts are preferred.
 * @param limit The last phase that matters.
 */
export function advanceSweep(
  record: IModelRecord, pose: ReturnType<typeof poseModel>, moments: readonly ISweepMoment[],
  pairs: readonly ISweepPair[], obstacles: readonly AutoMovieGeometryPhysicsGjkTypes.ISolid[], limit: number,
): ISweepMeeting | null {
  type Joint = IAutoMovieModelProducts.IJoint;
  const gjk = preparePhysicalShapeGjkAdmitted();
  const fixed = obstacles.map((solid) => gjk.admit(solid));
  /** The moving joints above each joint, from the base outwards, itself included. */
  const chains: Map<string, readonly Joint[]> = new Map();
  const moving: Set<string> = new Set();
  for (const joint of record.joints) {
    const above: readonly Joint[] = (joint.parent !== null &&
      chains.get(joint.parent)) ||
      [];
    const rest: readonly number[] = moments[0]!.state[joint.id]!;
    const moves: boolean = moments.some(({ state }) =>
      state[joint.id]!.some((value, i) => value !== rest[i]),
    );
    chains.set(joint.id, moves ? [...above, joint] : above);
    if (moves) moving.add(joint.id);
  }
  const sites: Map<string, number> = new Map(record.model.affordances.map(({ id }, i) => [id, i]));
  const waiting = pairs.map((pair) => ({ pair, phase: 0, over: false }));
  let last: IScene | null = null;
  let best = null as ISweepMeeting | null;
  let until: number = limit;
  for (;;) {
    let next: (typeof waiting)[number] | null = null;
    for (const row of waiting)
      if (
      !row.over &&
      row.phase <= until &&
      (!next ||
      row.phase < next.phase)
    )
      next = row;
    if (!next) return best;
    const { pair, phase } = next;
    const step = advance(pair, phase);
    if (step.met) {
      next.over = true;
      const { slack, certain } = step;
      const found: ISweepMeeting | null = best;
      if (!found) {
        best = { phase, pair, slack, certain };
        until = Math.min(limit, phase + slack);
      } else if (pair.part < found.pair.part)
        best = { phase: found.phase, slack: found.slack, pair, certain };
    } else if (phase >= 1) next.over = true;
    else next.phase = step.phase;
  }

  interface IScene {
    readonly phase: number;
    readonly posed: ReturnType<ReturnType<typeof poseModel>>;
    readonly solids: Map<number, readonly (AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid | undefined)[]>;
  }

  /** The model at one phase. Pairs that wait for the same phase share it. */
  function scene(phase: number): IScene {
    if (last?.phase === phase) return last;
    const k: number = piece(phase);
    const a: ISweepMoment = moments[k]!;
    const b: ISweepMoment = moments[k + 1]!;
    const share: number = (phase - a.phase) / (b.phase - a.phase);
    const state: IAutoMovieModelReader.IState = share === 0 ? a.state : share === 1 ? b.state
      : Object.fromEntries(Object.entries(a.state).map(([id, row]) =>
        [id, moving.has(id) ? row.map((value, i) => value * (1 - share) + b.state[id]![i]! * share) : row]));
    last = { phase, posed: pose(state), solids: new Map() };
    return last;
  }

  /** The piece that begins at or before a phase, and the last one at the end of the way. */
  function piece(phase: number): number {
    let k: number = 0;
    while (k < moments.length - 2 && moments[k + 1]!.phase <= phase) ++k;
    return k;
  }

  function advance(
    pair: ISweepPair,
    phase: number,
  ): { met: boolean; certain: boolean; phase: number; slack: number } {
    const { posed, solids } = scene(phase);
    let cores = solids.get(pair.part);
    if (!cores) {
      cores = posedPartSolids(record, pair.part, posed.part ? posed.part(pair.part) : posed.parts[pair.part]!)
        .map((shape) => gjk.admit(modelSolidCore(shape)));
      solids.set(pair.part, cores);
    }
    const core = cores[pair.shape];
    const { lower, upper, axis } = gjk.query(core, fixed[pair.obstacle]);
    const k: number = piece(phase);
    const speed: number = core
      ? closing(pair.part, core, posed, k, phase, axis)
      : Infinity;
    const slack: number = speed > 0 ? SWEEP_GAP / speed : 0;
    if (lower <= SWEEP_GAP)
      return { met: true, certain: upper <= SWEEP_GAP + Math.max(0, lower), phase, slack };
    const end: number = moments[k + 1]!.phase;
    const safe: number = speed > 0 ? Math.min(end, phase + lower / speed) : end;
    // A way too fast for a phase to state its steps cannot be advanced.
    return safe > phase || phase >= 1
      ? { met: false, certain: true, phase: safe, slack }
      : { met: true, certain: false, phase, slack };
  }

  /** Metres per phase by which the joints can close a gap along `axis` in the rest of a piece at most. */
  function closing(
    part: number, core: AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid, posed: IScene["posed"],
    k: number, phase: number, axis: IAutoMovieVector3 | undefined,
  ): number {
    const chain: readonly Joint[] = chains.get(
      record.links[record.model.parts[part]!.id]!,
    )!;
    const a: ISweepMoment = moments[k]!;
    const b: ISweepMoment = moments[k + 1]!;
    const rate = (id: string, i: number): number => (b.state[id]![i]! -
      a.state[id]![i]!) /
      (b.phase -
      a.phase);
    const turning: boolean[] = chain.map(({ id, axes }) =>
      axes.some(({ unit }, i) => unit === "deg" && rate(id, i) !== 0),
    );
    const towards: IAutoMovieVector3 | undefined = axis && normalize(axis);
    let speed: number = 0;
    // How far the joints further out can carry a point from where it is now.
    let drift: number = 0;
    for (let j: number = chain.length - 1; j >= 0; --j) {
      const { id, axes } = chain[j]!;
      const at: number | undefined = sites.get(id);
      if (at === undefined) throw new RangeError(`Missing posed joint frame of ${id}`);
      const { frame } = posed.site ? posed.site(at) : posed.affordances[at]!;
      let slide: number = 0;
      let turn: number = 0;
      let way: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const [i, { unit, direction }] of axes.entries()) {
        if (unit === "deg") turn += Math.abs(rate(id, i)) * (Math.PI / 180);
        else {
          slide += Math.abs(rate(id, i)) * length(direction);
          way = add(way, scale(direction, rate(id, i)));
        }
      }
      const left: number = b.phase - phase;
      const reach: number = !turn ? 0 : drift + slide * left + core.radius +
        core.points.reduce((most, point) => Math.max(most, length(subtract(point, frame.translation))), 0);
      // A slide keeps its direction where nothing that carries it turns.
      const straight: boolean = axes.every(({ unit }) => unit === "m") &&
        !turning.slice(0, j).some(Boolean);
      speed +=
        turn * reach + (straight && towards ? Math.abs(dot(rotateVector(frame.rotation, way), towards)) : slide);
      drift += (slide + turn * reach) * left;
    }
    return speed;
  }
}
