import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IPlacedCore } from "../model-runtime/IPlacedCore";
import { packPlace } from "../model-runtime/packPlace";
import type { poseModel } from "../model-runtime/poseModel";
import type { prepareModelCores } from "../model-runtime/prepareModelCores";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import { add, dot, length, scale } from "../vectors/vector3";
import type { ISweepMeeting } from "./ISweepMeeting";
import type { ISweepMoment } from "./ISweepMoment";
import type { ISweepPair } from "./ISweepPair";
import { SWEEP_GAP } from "./SWEEP_GAP";

/**
 * Find the first contact of any solids on any chain of joints.
 *
 * At each step the gap of a pair is divided by the fastest that the joints can
 * close it, and nothing can touch before that. The speed counts each slide along the
 * direction of the gap, and each turn at the farthest point that it carries.
 *
 * @reference Mirtich, Impulse-based Dynamic Simulation of Rigid Body Systems, 1996:
 *   conservative advancement
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): conservative advancement, the method alone
 * @param moments The moments between which every coordinate runs straight.
 * @param pairs The pairs in the order in which simultaneous contacts are preferred.
 * @param obstacles What the pairs name, where it stands. One that no pair names may be null.
 * @param limit The last phase that matters.
 */
export function advanceSweep(
  record: IModelRecord, cores: ReturnType<typeof prepareModelCores>, pose: ReturnType<typeof poseModel>,
  moments: readonly ISweepMoment[], pairs: readonly ISweepPair[], obstacles: readonly (ISeparationCore | null)[],
  limit: number,
): ISweepMeeting | null {
  type Joint = IAutoMovieModelProducts.IJoint;
  const still: Float64Array = packPlace(identity());
  const work: ISeparationWorkspace = createSeparationWorkspace([
    ...[...new Set(pairs.map(({ part }) => part))].flatMap((part) => cores(part, record.model.parts[part]!).map((
      { core },
    ) => core)),
    ...obstacles.filter((core) => core !== null),
  ]);
  const found: ISeparation = createSeparation();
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
    readonly solids: Map<number, readonly IPlacedCore[]>;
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
    let lo: number = 0;
    let hi: number = moments.length - 2;
    while (lo < hi) {
      const mid: number = (lo + hi + 1) >>> 1;
      if (moments[mid]!.phase <= phase) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  function advance(
    pair: ISweepPair,
    phase: number,
  ): { met: boolean; certain: boolean; phase: number; slack: number } {
    const { posed, solids } = scene(phase);
    let placed = solids.get(pair.part);
    if (!placed) {
      placed =
        cores(pair.part, posed.part ? posed.part(pair.part) : posed.parts[pair.part]!);
      solids.set(pair.part, placed);
    }
    const solid: IPlacedCore = placed[pair.shape]!;
    separateCores(
      solid.core,
      solid.place,
      0,
      obstacles[pair.obstacle]!,
      still,
      0,
      Infinity,
      work,
      found,
    );
    const { distance, normal } = found;
    const k: number = piece(phase);
    const speed: number = closing(pair.part, solid, posed, k, phase, normal);
    const slack: number = speed > 0 ? SWEEP_GAP / speed : 0;
    if (distance <= SWEEP_GAP)
      return { met: true, certain: true, phase, slack };
    const end: number = moments[k + 1]!.phase;
    const safe: number = speed > 0
      ? Math.min(end, phase + distance / speed)
      : end;
    // A way too fast for a phase to state its steps cannot be advanced.
    return safe > phase || phase >= 1
      ? { met: false, certain: true, phase: safe, slack }
      : { met: true, certain: false, phase, slack };
  }

  /** Metres per phase by which the joints can close a gap along `towards` in the rest of a piece at most. */
  function closing(
    part: number, solid: IPlacedCore, posed: IScene["posed"],
    k: number, phase: number, towards: IAutoMovieVector3,
  ): number {
    const chain: readonly Joint[] = chains.get(
      record.links[record.model.parts[part]!.id]!,
    )!;
    const a: ISweepMoment = moments[k]!;
    const b: ISweepMoment = moments[k + 1]!;
    const invSpan: number = 1 / (b.phase - a.phase);
    const rate = (id: string, i: number): number =>
      (b.state[id]![i]! - a.state[id]![i]!) * invSpan;
    const turningAbove: boolean[] = new Array<boolean>(chain.length);
    let anyAboveTurns: boolean = false;
    for (let j: number = 0; j < chain.length; ++j) {
      turningAbove[j] = anyAboveTurns;
      if (!anyAboveTurns) {
        const { id, axes } = chain[j]!;
        for (let i: number = 0; i < axes.length; ++i) {
          if (axes[i]!.unit === "deg" && rate(id, i) !== 0) {
            anyAboveTurns = true;
            break;
          }
        }
      }
    }
    let speed: number = 0;
    // How far the joints further out can carry a point from where it is now.
    let drift: number = 0;
    for (let j: number = chain.length - 1; j >= 0; --j) {
      const { id, axes } = chain[j]!;
      const frame: IAutoMovieTransform = posed.joint(id);
      let slide: number = 0;
      let turn: number = 0;
      let way: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let allMetres: boolean = true;
      for (const [i, { unit, direction }] of axes.entries()) {
        if (unit === "deg") {
          allMetres = false;
          turn += Math.abs(rate(id, i)) * (Math.PI / 180);
        } else {
          if (unit !== "m") allMetres = false;
          slide += Math.abs(rate(id, i)) * length(direction);
          way = add(way, scale(direction, rate(id, i)));
        }
      }
      const left: number = b.phase - phase;
      const reach: number = !turn
        ? 0
        : drift + slide * left + farthestFrom(solid, frame.translation);
      // A slide keeps its direction where nothing that carries it turns.
      const straight: boolean = allMetres && !turningAbove[j];
      speed +=
        turn * reach + (straight ? Math.abs(dot(rotateVector(frame.rotation, way), towards)) : slide);
      drift += (slide + turn * reach) * left;
    }
    return speed;
  }
}

/** Distance of a point to the farthest point of a placed solid. */
function farthestFrom(
  { core: { vertices, radius }, place }: IPlacedCore,
  point: IAutoMovieVector3,
): number {
  const { x, y, z }: IAutoMovieVector3 = prepareLocalPoint({
    position: { x: place[0]!, y: place[1]!, z: place[2]! },
    rotation: { x: place[3]!, y: place[4]!, z: place[5]!, w: place[6]! },
  })(point);
  let most: number = 0;
  for (let at: number = 0; at < vertices.length; at += 3)
    most =
      Math.max(most, hypotBinary64(vertices[at]! - x, vertices[at + 1]! - y, vertices[at + 2]! - z));
  return most + radius;
}
