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
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import { dot, length } from "../vectors/vector3";
import type { ISweepMeeting } from "./ISweepMeeting";
import type { ISweepMoment } from "./ISweepMoment";
import type { ISweepPair } from "./ISweepPair";
import { SWEEP_GAP } from "./SWEEP_GAP";

interface IQueueEntry {
  readonly order: number;
  readonly pair: ISweepPair;
  phase: number;
}

interface IPieceJointRate {
  readonly id: string;
  readonly slide: number;
  readonly turn: number;
  readonly way: IAutoMovieVector3;
  readonly allMetres: boolean;
  readonly turns: boolean;
}

interface IPieceChainInfo {
  readonly joints: readonly IPieceJointRate[];
  readonly turningAbove: readonly boolean[];
}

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
  const axisLengths: Map<string, readonly number[]> = new Map();
  for (const joint of record.joints) {
    const above: readonly Joint[] = (joint.parent !== null &&
      chains.get(joint.parent)) ||
      [];
    const rest: readonly number[] = moments[0]!.state[joint.id]!;
    const moves: boolean = moments.some(({ state }) =>
      state[joint.id]!.some((value, i) => value !== rest[i]),
    );
    chains.set(joint.id, moves ? [...above, joint] : above);
    if (moves) {
      moving.add(joint.id);
      axisLengths.set(
        joint.id,
        joint.axes.map(({ direction }) => length(direction)),
      );
    }
  }

  // Cache per-piece joint rates and turning prefixes once per (piece, link).
  const pieceJointCache: (Map<string, IPieceJointRate> | undefined)[] = new Array(
    Math.max(0, moments.length - 1),
  );
  const pieceChainCache: (Map<string, IPieceChainInfo> | undefined)[] = new Array(
    Math.max(0, moments.length - 1),
  );
  // Rigidly attached leaf-joint reach is invariant across the entire sweep.
  const leafReachByPart: (number[] | undefined)[] = [];

  // Binary min-heap ordered by (phase, order) for O(log P) priority updates.
  const heap: IQueueEntry[] = pairs.map((pair, order) => ({ order, pair, phase: 0 }));
  let last: IScene | null = null;
  let best = null as ISweepMeeting | null;
  let until: number = limit;
  while (heap.length > 0) {
    const next: IQueueEntry = heap[0]!;
    if (next.phase > until) return best;
    const { pair, phase } = next;
    const step = advance(pair, phase);
    if (step.met) {
      popMin();
      const { slack, certain } = step;
      const prevBest: ISweepMeeting | null = best;
      if (!prevBest) {
        best = { phase, pair, slack, certain };
        until = Math.min(limit, phase + slack);
      } else if (pair.part < prevBest.pair.part) {
        best = { phase: prevBest.phase, slack: prevBest.slack, pair, certain };
      }
    } else if (phase >= 1 || step.phase > until) {
      popMin();
    } else {
      next.phase = step.phase;
      siftDown(0);
    }
  }
  return best;

  function less(a: IQueueEntry, b: IQueueEntry): boolean {
    return a.phase < b.phase || (a.phase === b.phase && a.order < b.order);
  }

  function popMin(): void {
    const tail: IQueueEntry = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = tail;
      siftDown(0);
    }
  }

  function siftDown(index: number): void {
    const count: number = heap.length;
    let i: number = index;
    const item: IQueueEntry = heap[i]!;
    for (;;) {
      const left: number = (i << 1) + 1;
      if (left >= count) break;
      const right: number = left + 1;
      const smallest: number =
        right < count && less(heap[right]!, heap[left]!) ? right : left;
      if (!less(heap[smallest]!, item)) break;
      heap[i] = heap[smallest]!;
      i = smallest;
    }
    heap[i] = item;
  }

  interface IScene {
    readonly phase: number;
    readonly posed: ReturnType<ReturnType<typeof poseModel>>;
    readonly solids: Map<number, readonly IPlacedCore[]>;
  }

  /** The model at one phase. Pairs that wait for the same phase share it. */
  function scene(phase: number, k: number): IScene {
    if (last?.phase === phase) return last;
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

  function chainInfo(k: number, link: string): IPieceChainInfo {
    let byLink = pieceChainCache[k];
    if (!byLink) pieceChainCache[k] = byLink = new Map();
    const cached = byLink.get(link);
    if (cached !== undefined) return cached;
    let byJoint = pieceJointCache[k];
    if (!byJoint) pieceJointCache[k] = byJoint = new Map();
    const a: ISweepMoment = moments[k]!;
    const b: ISweepMoment = moments[k + 1]!;
    const invSpan: number = 1 / (b.phase - a.phase);
    const chain: readonly Joint[] = chains.get(link)!;
    const joints: IPieceJointRate[] = new Array<IPieceJointRate>(chain.length);
    const turningAbove: boolean[] = new Array<boolean>(chain.length);
    let anyAboveTurns: boolean = false;
    for (let j: number = 0; j < chain.length; ++j) {
      turningAbove[j] = anyAboveTurns;
      const joint: Joint = chain[j]!;
      let info: IPieceJointRate | undefined = byJoint.get(joint.id);
      if (info === undefined) {
        const aRow: readonly number[] = a.state[joint.id]!;
        const bRow: readonly number[] = b.state[joint.id]!;
        const lengths: readonly number[] = axisLengths.get(joint.id)!;
        let slide: number = 0;
        let turn: number = 0;
        let wx: number = 0;
        let wy: number = 0;
        let wz: number = 0;
        let allMetres: boolean = true;
        let turns: boolean = false;
        for (let i: number = 0; i < joint.axes.length; ++i) {
          const { unit, direction } = joint.axes[i]!;
          const rate: number = (bRow[i]! - aRow[i]!) * invSpan;
          if (unit === "deg") {
            allMetres = false;
            if (rate !== 0) {
              turns = true;
              turn += Math.abs(rate) * (Math.PI / 180);
            }
          } else {
            if (unit !== "m") allMetres = false;
            slide += Math.abs(rate) * lengths[i]!;
            wx += direction.x * rate;
            wy += direction.y * rate;
            wz += direction.z * rate;
          }
        }
        info = {
          id: joint.id,
          slide,
          turn,
          way: { x: wx, y: wy, z: wz },
          allMetres,
          turns,
        };
        byJoint.set(joint.id, info);
      }
      joints[j] = info;
      if (info.turns) anyAboveTurns = true;
    }
    const built: IPieceChainInfo = { joints, turningAbove };
    byLink.set(link, built);
    return built;
  }

  function advance(
    pair: ISweepPair,
    phase: number,
  ): { met: boolean; certain: boolean; phase: number; slack: number } {
    const k: number = piece(phase);
    const { posed, solids } = scene(phase, k);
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
    const speed: number = closing(pair.part, pair.shape, solid, posed, k, phase, normal);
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
    part: number, shape: number, solid: IPlacedCore, posed: IScene["posed"],
    k: number, phase: number, towards: IAutoMovieVector3,
  ): number {
    const link: string = record.links[record.model.parts[part]!.id]!;
    const { joints, turningAbove }: IPieceChainInfo = chainInfo(k, link);
    const left: number = moments[k + 1]!.phase - phase;
    let speed: number = 0;
    // How far the joints further out can carry a point from where it is now.
    let drift: number = 0;
    const lastIndex: number = joints.length - 1;
    for (let j: number = lastIndex; j >= 0; --j) {
      const { id, slide, turn, way, allMetres } = joints[j]!;
      const straight: boolean = allMetres && !turningAbove[j];
      const needFrame: boolean = turn !== 0 || (straight && slide !== 0);
      const frame: IAutoMovieTransform | undefined = needFrame ? posed.joint(id) : undefined;
      let reach: number = 0;
      if (turn !== 0) {
        let farthest: number;
        if (j === lastIndex) {
          // No moving joint separates the leaf joint from the solid, so pivot reach is invariant.
          let byShape: number[] | undefined = leafReachByPart[part];
          const cachedReach: number | undefined = byShape?.[shape];
          if (cachedReach !== undefined) {
            farthest = cachedReach;
          } else {
            farthest = farthestFrom(solid, frame!.translation);
            if (!byShape) leafReachByPart[part] = byShape = [];
            byShape[shape] = farthest;
          }
        } else {
          farthest = farthestFrom(solid, frame!.translation);
        }
        reach = drift + slide * left + farthest;
      }
      // A slide keeps its direction where nothing that carries it turns.
      speed +=
        turn * reach +
        (straight
          ? (slide !== 0 ? Math.abs(dot(rotateVector(frame!.rotation, way), towards)) : 0)
          : slide);
      drift += (slide + turn * reach) * left;
    }
    return speed;
  }
}

/** Distance of a point to the farthest point of a placed solid (zero-allocation conjugate transform). */
function farthestFrom(
  { core: { vertices, radius }, place }: IPlacedCore,
  point: IAutoMovieVector3,
): number {
  const dx: number = point.x - place[0]!;
  const dy: number = point.y - place[1]!;
  const dz: number = point.z - place[2]!;
  // Conjugate unit quaternion (-qx, -qy, -qz, qw) maps world offset into solid local frame.
  const qx: number = -place[3]!;
  const qy: number = -place[4]!;
  const qz: number = -place[5]!;
  const qw: number = place[6]!;
  const tx: number = 2 * (qy * dz - qz * dy);
  const ty: number = 2 * (qz * dx - qx * dz);
  const tz: number = 2 * (qx * dy - qy * dx);
  const lx: number = dx + qw * tx + (qy * tz - qz * ty);
  const ly: number = dy + qw * ty + (qz * tx - qx * tz);
  const lz: number = dz + qw * tz + (qx * ty - qy * tx);
  let most: number = 0;
  for (let at: number = 0; at < vertices.length; at += 3) {
    const dist: number = hypotBinary64(
      vertices[at]! - lx,
      vertices[at + 1]! - ly,
      vertices[at + 2]! - lz,
    );
    if (dist > most) most = dist;
  }
  return most + radius;
}
