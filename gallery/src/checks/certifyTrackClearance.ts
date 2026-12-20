import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SceneTrack } from "../scenes/SceneTrack";
import { canonicalBoneOf, storedFigureToWorld } from "./readStoredFigure";

/**
 * Certify that a decoded figure's colliders keep clear of fixed obstacles over
 * every interval between its stored keys, not only at the keys.
 *
 * Playback interpolates each joint's parent-local offset linearly and its world
 * rotation along the shorter arc (`prepareFigureTracks`). For a joint whose
 * parent turns by θ while its local offset `d` changes by Δd, the second
 * derivative of its world position over one key interval is at most
 * `θ² max|d| + 2θ|Δd|` plus its parent's, so it leaves its chord by at most an
 * eighth of that sum (NIST DLMF 3.3.5). This is derived here from the decoded
 * keys, independently of the playback code's own framing bound.
 *
 * Between two samples `1/n` of an interval apart, a collider point
 * at reach ρ from its joint moves at most half the joint's sampled chord, the
 * chord remainder over `n²` and `ρθ/2n` from the nearer sample. A signed
 * distance to a fixed solid changes by no more than its nearest point moves, so
 * the lesser sampled distance less that travel bounds the whole sub-interval.
 *
 * Like conservative advancement in FCL (`continuous_collision.h`,
 * `CCDC_CONSERVATIVE_ADVANCEMENT`) and Tight-Inclusion's interval root finder
 * (`interval_root_finder.cpp`), an interval is cleared only by such a bound.
 * Unresolved sub-intervals are bisected; a sample deeper than the allowance is
 * a counterexample, and an interval still unresolved at the finest split is
 * reported as uncertified, never as clear.
 */
export namespace certifyTrackClearance {
  /** A fixed solid the figure must keep clear of. */
  export interface IObstacle {
    /** Its scene subject, for the report. */
    subject: string;

    /** Its shapes, each in the obstacle's own frame. */
    shapes: readonly IAutoMoviePhysicalShape[];

    /** Its world frame, constant over the take. */
    pose: IAutoMovieRigidTransform;
  }

  /** What one certification reads. */
  export interface IInput {
    /** The decoded track. */
    track: SceneTrack.ITrack;

    /** The figure's group in the track. */
    group: number;

    /** The figure's collider segments at rest. */
    segments: readonly IAutoMovieMotionHumanColliders.ISegment[];

    /** Places the segments on resolved bones. */
    place: (bones: IAutoMovieResolvedBones) => readonly IAutoMovieMotionHumanColliders.IPlaced[];

    /** The fixed solids. */
    obstacles: readonly IObstacle[];

    /** Depth a collider may press into an obstacle, metres. */
    allowance: number;

    /** First film second read, zero when absent. */
    from?: number;

    /** Last film second read, the track's end when absent. */
    to?: number;

    /** Finest split of one key interval, a power of two; 64 when absent. */
    finest?: number;
  }

  /** One sampled distance between a collider bone and an obstacle. */
  export interface IWitness {
    /** Film second. */
    time: number;

    /** The collider's bone. */
    bone: AutoMovieHumanoidBone;

    /** The obstacle's subject. */
    subject: string;

    /** Signed distance, metres, negative inside. */
    distance: number;
  }

  /** An interval neither cleared nor refuted at the finest split. */
  export interface IUncertified {
    /** Its first film second. */
    from: number;

    /** Its last film second. */
    to: number;

    /** The best lower bound reached, metres. */
    bound: number;
  }

  /** What the certification found. */
  export interface IResult {
    /** Key intervals read. */
    intervals: number;

    /** The least exact distance sampled anywhere, or null with no obstacle near. */
    least: IWitness | null;

    /** The deepest sample of each refuted key interval, in film order. */
    penetrations: IWitness[];

    /** Intervals the bound could not clear, in film order. */
    uncertified: IUncertified[];
  }

  /**
   * Certify one figure against fixed obstacles.
   *
   * @param input The track, figure and obstacles.
   * @returns The intervals refuted or left uncertified, and the least distance.
   * @throws {AssertionError} When the track carries no joint for a collider.
   */
  export function certify(input: IInput): IResult {
    const reader: SceneTrack.IPrepared = SceneTrack.prepare(input.track);
    const figure: SceneTrack.IFigure | undefined = input.track.figures?.[input.group];
    if (figure === undefined)
      throw new Error(`Group ${input.group} carries no figure`);
    const order: readonly string[] = input.track.orders[input.group]!;
    const joints: readonly IJoint[] = bindJoints(order, figure);
    const reach: ReadonlyMap<AutoMovieHumanoidBone, number> = segmentReach(input.segments);
    const obstacles: readonly IPreparedObstacle[] = input.obstacles.map(prepareObstacle);
    const rows: Map<string, number> = new Map();
    for (const [row, joint] of order.entries()) {
      const bone: AutoMovieHumanoidBone | undefined = canonicalBoneOf(joint);
      if (bone !== undefined) rows.set(bone, row);
    }
    // A placement leaves out a collider whose bone is missing, so an unread
    // collider would otherwise pass as clear.
    for (const bone of reach.keys()) assert(rows.has(bone), `The track carries no ${bone}`);
    const finest: number = input.finest ?? 64;
    const times: (frame: number) => number = frameTimes(input.track);
    const last: number = input.track.frames - 1;
    const from: number = input.from ?? 0;
    const to: number = input.to ?? times(last);
    const result: IResult = { intervals: 0, least: null, penetrations: [], uncertified: [] };
    const context: ISplitContext = {
      input,
      reader,
      rows,
      reach,
      distance: prepareDistances(input, obstacles, reach),
      result,
    };
    for (let frame: number = 0; frame < last; ++frame) {
      const start: number = times(frame);
      const end: number = times(frame + 1);
      if (end < from || start > to) continue;
      ++result.intervals;
      const a: readonly IKey[] = keyAt(reader, input.group, order, start);
      const b: readonly IKey[] = keyAt(reader, input.group, order, end);
      const turns: Float64Array = new Float64Array(a.length);
      for (const joint of joints) turns[joint.row] = arc(a[joint.row]!.rotation, b[joint.row]!.rotation);
      const interval: IIntervalBounds = { start, end, padding: chordPadding(joints, a, b), turns };
      let verdict: IVerdict = { kind: "uncertified", bound: -Infinity };
      for (let pieces: number = 1; pieces <= finest; pieces *= 2) {
        verdict = splitInterval(context, interval, pieces);
        if (verdict.kind !== "uncertified") break;
      }
      if (verdict.kind === "refuted") result.penetrations.push(verdict.witness);
      else if (verdict.kind === "uncertified")
        result.uncertified.push({ from: start, to: end, bound: verdict.bound });
    }
    return result;
  }

  /**
   * Resolve one decoded pose of a figure group to rig bones in world space.
   *
   * @param placements The group's decoded placements, as the display stores them.
   * @returns Bones by their rig index; joints the rig lacks are left out.
   */
  export function resolve(placements: readonly SceneTrack.IPlacement[]): IAutoMovieResolvedBone[] {
    const bones: IAutoMovieResolvedBone[] = [];
    for (const placement of placements) {
      const bone: AutoMovieHumanoidBone | undefined = canonicalBoneOf(placement.bone);
      if (bone === undefined) continue;
      const { position, rotation }: IAutoMovieRigidTransform = storedFigureToWorld(placement);
      bones[AutoMovieGeometryBoneIndex[bone]] = {
        bone,
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        worldPosition: position,
        worldRotation: rotation,
      };
    }
    return bones;
  }
}

/** A row of the figure and its parent row. */
interface IJoint {
  row: number;
  bone: string;
  parent: IJoint | undefined;
}

/** A decoded key: world position and rotation of one row. */
interface IKey {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

/** An obstacle with its world bounds bound once. */
interface IPreparedObstacle extends certifyTrackClearance.IObstacle {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

type IVerdict =
  | { kind: "clear" }
  | { kind: "refuted"; witness: certifyTrackClearance.IWitness }
  | { kind: "uncertified"; bound: number };

/** Signed distances of every placed segment near any obstacle. */
type DistanceReader = (
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  time: number,
  least: (witness: certifyTrackClearance.IWitness) => void,
) => Map<string, number>;

/** Rows in parent-first order. */
function bindJoints(order: readonly string[], figure: SceneTrack.IFigure): IJoint[] {
  const parents: Map<string, string | null> = new Map(
    figure.bones.map(({ bone, parent }): [string, string | null] => [bone, parent]),
  );
  const rows: Map<string, IJoint> = new Map();
  const sorted: IJoint[] = [];
  function bind(bone: string): IJoint | undefined {
    const known: IJoint | undefined = rows.get(bone);
    if (known !== undefined) return known;
    const row: number = order.indexOf(bone);
    if (row < 0) return undefined;
    const parentName: string | null | undefined = parents.get(bone);
    const joint: IJoint = {
      row,
      bone,
      parent: parentName === null || parentName === undefined ? undefined : bind(parentName),
    };
    rows.set(bone, joint);
    sorted.push(joint);
    return joint;
  }
  for (const bone of order) bind(bone);
  return sorted;
}

/** The farthest collider point from each bone's joint, metres. */
function segmentReach(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
): Map<AutoMovieHumanoidBone, number> {
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const reach: Map<AutoMovieHumanoidBone, number> = new Map();
  for (const segment of segments) {
    let extent: number = 0;
    for (const shape of segment.shapes) {
      const { min, max } = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(identity);
      for (const x of [min.x, max.x])
        for (const y of [min.y, max.y])
          for (const z of [min.z, max.z])
            extent = Math.max(extent, Math.hypot(x, y, z));
    }
    const bone: AutoMovieHumanoidBone = segment.bone as AutoMovieHumanoidBone;
    const total: number = AutoMovieGeometryVector3.length(segment.offset) + extent;
    reach.set(bone, Math.max(reach.get(bone) ?? 0, total));
  }
  return reach;
}

function prepareObstacle(obstacle: certifyTrackClearance.IObstacle): IPreparedObstacle {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const shape of obstacle.shapes) {
    const bounds = AutoMovieGeometryPhysics.preparePhysicalShapeBounds(shape)(obstacle.pose);
    min.x = Math.min(min.x, bounds.min.x);
    min.y = Math.min(min.y, bounds.min.y);
    min.z = Math.min(min.z, bounds.min.z);
    max.x = Math.max(max.x, bounds.max.x);
    max.y = Math.max(max.y, bounds.max.y);
    max.z = Math.max(max.z, bounds.max.z);
  }
  return { ...obstacle, min, max };
}

/** Film second of each stored frame, the last one at the exact end. */
function frameTimes(track: SceneTrack.ITrack): (frame: number) => number {
  const last: number = track.frames - 1;
  return (frame: number): number =>
    frame === last && track.duration !== undefined ? track.duration : frame / track.fps;
}

function keyAt(
  reader: SceneTrack.IPrepared,
  group: number,
  order: readonly string[],
  seconds: number,
): IKey[] {
  const placements: SceneTrack.IPlacement[] = reader.sample(seconds)[group]!;
  if (placements.length !== order.length) throw new Error("A decoded group changed its order");
  return placements.map(({ position, rotation }): IKey => ({ position, rotation }));
}

/** Each row's bound on leaving its chord over one key interval, metres. */
function chordPadding(joints: readonly IJoint[], a: readonly IKey[], b: readonly IKey[]): Float64Array {
  const padding: Float64Array = new Float64Array(a.length);
  for (const joint of joints) {
    const parent: IJoint | undefined = joint.parent;
    if (parent === undefined) continue;
    const turn: number = arc(a[parent.row]!.rotation, b[parent.row]!.rotation);
    const before: IAutoMovieVector3 = local(a, parent.row, joint.row);
    const after: IAutoMovieVector3 = local(b, parent.row, joint.row);
    const radius: number = Math.max(AutoMovieGeometryVector3.length(before), AutoMovieGeometryVector3.length(after));
    padding[joint.row] = padding[parent.row]! +
      turn * (turn * radius + 2 * AutoMovieGeometryVector3.distance(before, after)) / 8;
  }
  return padding;
}

/** A child's offset in its parent's frame. */
function local(keys: readonly IKey[], parent: number, child: number): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(keys[parent]!.rotation),
    AutoMovieGeometryVector3.subtract(keys[child]!.position, keys[parent]!.position),
  );
}

/** Rotation angle between two unit quaternions, radians. */
function arc(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return 2 * Math.acos(Math.min(1, Math.abs(AutoMovieGeometryQuaternion.dot(a, b))));
}

function prepareDistances(
  input: certifyTrackClearance.IInput,
  obstacles: readonly IPreparedObstacle[],
  reach: ReadonlyMap<AutoMovieHumanoidBone, number>,
): DistanceReader {
  const pairs: Map<IAutoMoviePhysicalShape, ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance>[][]> =
    new Map();
  for (const segment of input.segments)
    for (const shape of segment.shapes)
      pairs.set(shape, obstacles.map((obstacle) =>
        obstacle.shapes.map((part) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, part))));
  return (placed, time, least) => {
    // Keyed by bone and obstacle; a far bone keeps its box gap less its reach.
    const out: Map<string, number> = new Map();
    for (const segment of placed) {
      const extent: number = reach.get(segment.bone) ?? 0;
      for (const [index, obstacle] of obstacles.entries()) {
        const key: string = `${segment.bone}|${index}`;
        const gap: number = boxGap(segment.pose.position, obstacle) - extent;
        let distance: number;
        if (gap > NEAR) distance = gap;
        else {
          distance = Infinity;
          for (const shape of segment.shapes)
            for (const reader of pairs.get(shape)![index]!)
              distance = reader(segment.pose, obstacle.pose, distance);
          least({ time, bone: segment.bone, subject: obstacle.subject, distance });
        }
        out.set(key, Math.min(out.get(key) ?? Infinity, distance));
      }
    }
    return out;
  };
}

/** Beyond this box gap a segment's exact distance is not read, metres. */
const NEAR: number = 0.05;

function boxGap(point: IAutoMovieVector3, box: IPreparedObstacle): number {
  const dx: number = Math.max(box.min.x - point.x, 0, point.x - box.max.x);
  const dy: number = Math.max(box.min.y - point.y, 0, point.y - box.max.y);
  const dz: number = Math.max(box.min.z - point.z, 0, point.z - box.max.z);
  return Math.hypot(dx, dy, dz);
}

/** One key interval's decoded bounds: chord padding and world turn per row. */
interface IIntervalBounds {
  start: number;
  end: number;
  padding: Float64Array;
  turns: Float64Array;
}

/** What every split of every interval shares. */
interface ISplitContext {
  input: certifyTrackClearance.IInput;
  reader: SceneTrack.IPrepared;
  rows: ReadonlyMap<string, number>;
  reach: ReadonlyMap<AutoMovieHumanoidBone, number>;
  distance: DistanceReader;
  result: certifyTrackClearance.IResult;
}

function splitInterval(context: ISplitContext, interval: IIntervalBounds, pieces: number): IVerdict {
  const { input, reader, rows, reach, distance, result } = context;
  const { start, end, padding, turns } = interval;
  const samples: { positions: IAutoMovieVector3[]; distances: Map<string, number> }[] = [];
  const deepest: { witness: certifyTrackClearance.IWitness | null } = { witness: null };
  for (let i: number = 0; i <= pieces; ++i) {
    const time: number = i === pieces ? end : start + (end - start) * (i / pieces);
    const placements: SceneTrack.IPlacement[] = reader.sample(time)[input.group]!;
    const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      input.place(certifyTrackClearance.resolve(placements));
    const distances: Map<string, number> = distance(placed, time, (witness: certifyTrackClearance.IWitness): void => {
      if (result.least === null || witness.distance < result.least.distance) result.least = witness;
      if (
        witness.distance < -input.allowance &&
        (deepest.witness === null || witness.distance < deepest.witness.distance)
      )
        deepest.witness = witness;
    });
    samples.push({ positions: placements.map(({ position }) => position), distances });
  }
  if (deepest.witness !== null) return { kind: "refuted", witness: deepest.witness };

  let bound: number = Infinity;
  for (let i: number = 0; i < pieces; ++i) {
    const first = samples[i]!;
    const second = samples[i + 1]!;
    for (const [key, near] of first.distances) {
      const far: number = second.distances.get(key) ?? Infinity;
      const bone: AutoMovieHumanoidBone = key.slice(0, key.indexOf("|")) as AutoMovieHumanoidBone;
      const row: number = rows.get(bone)!;
      const travel: number =
        AutoMovieGeometryVector3.distance(first.positions[row]!, second.positions[row]!) / 2 +
        padding[row]! / (pieces * pieces) +
        (reach.get(bone) ?? 0) * turns[row]! / (2 * pieces);
      bound = Math.min(bound, Math.min(near, far) - travel);
    }
  }
  return bound >= -input.allowance ? { kind: "clear" } : { kind: "uncertified", bound };
}
