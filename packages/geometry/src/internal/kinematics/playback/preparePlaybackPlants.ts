import { acosBinary64, hypotBinary64 } from "../../binary64/binary64Operations";
import { conjugateQuaternionRow } from "../../quaternion-rows/conjugateQuaternionRow";
import { normalizeQuaternionRow } from "../../quaternion-rows/normalizeQuaternionRow";
import { rotateVectorByQuaternionRow } from "../../quaternion-rows/rotateVectorByQuaternionRow";
import { slerpQuaternionRows } from "../../quaternion-rows/slerpQuaternionRows";
import type { IPlaybackJointSpec } from "./IPlaybackJointSpec";

/**
 * Choose a translation origin for each articulated tree and interval.
 *
 * A single plant determines the translation left free by forward kinematics,
 * whether it rests in the world or on an entry that moves. Only use an entire
 * declared interval whose packed ends give one place: identical numbers in the
 * world, and in the frame of a carrier numbers that agree within the rounding of
 * the stored whole units. A moving end, a handoff, competing anchors or trees
 * that carry one another must retain their recorded evidence.
 */
export function preparePlaybackPlants(
  specs: readonly IPlaybackJointSpec[],
  sorted: readonly { index: number; parent: number }[],
  values: ArrayLike<number>,
  width: number,
  first: number,
  count: number,
  entrySize: number,
  positionScale: number,
  clock: { fps: number; frames: number; duration?: number },
): {
  place(
    frame: number,
    t: number,
    positions: Float64Array,
    rotations: Float64Array,
  ): void;
  bound(
    frame: number,
    padding: Float64Array,
    turns: Float64Array,
    maximum: number,
  ): number;
} {
  const trees: Map<number, number[]> = new Map();
  const roots: Int32Array = new Int32Array(specs.length);
  const anchors: Map<number, IGroup> = new Map();
  // Place and rotation of a carrier, and the two readings of a held joint in it.
  const carried: Float64Array = new Float64Array(7);
  const inverse: Float64Array = new Float64Array(4);
  const point: Float64Array = new Float64Array(3);
  const ends: Float64Array = new Float64Array(6);
  const time = (frame: number): number => frame === clock.frames - 1 && clock.duration !== undefined
    ? clock.duration
    : frame / clock.fps;
  for (const { index, parent } of sorted) {
    const root: number = parent < 0 ? index : roots[parent]!;
    roots[index] = root;
    if (parent < 0) trees.set(root, []);
    trees.get(root)!.push(index);
    for (const { start, end, carrier = -1 } of specs[index]!.plants ?? []) {
      if (end <= time(first) || start >= time(first + count - 1)) continue;
      let group: IGroup | undefined = anchors.get(root);
      if (group === undefined) anchors.set(root, group = {
        slots: new Int32Array(count).fill(-1), carriers: new Int32Array(count).fill(-1),
        origins: new Float64Array(6 * count), members: trees.get(root)!,
      });
      const { slots, carriers, origins } = group;
      // Check the actual timestamps after bracketing, including a shortened last interval.
      for (let f: number = Math.max(first, Math.floor(start * clock.fps) - 1);
        f + 1 < first + count && time(f + 1) <= end; ++f) {
        if (time(f) < start) continue;
        const i: number = f - first;
        const free: boolean = slots[i] === -1 ||
          (slots[i] === index &&
          carriers[i] === carrier);
        slots[i] = free && holds(index, carrier, f) ? index : -2;
        carriers[i] = carrier;
        origins.set(ends, 6 * i);
      }
    }
  }
  const groups: readonly IGroup[] = [...anchors.values()];
  for (let i: number = 0; i + 1 < count; ++i) {
    const circular: readonly IGroup[] = groups.filter((group) =>
      circles(group, i),
    );
    for (const { slots } of circular) slots[i] = -2;
  }
  const settled: Set<IGroup> = new Set();

  return {
    place(frame, t, positions, rotations): void {
      const i: number = frame - first;
      settle(i, ({ slots, carriers, origins, members }) => {
        const anchor: number = slots[i]!;
        const carrier: number = carriers[i]!;
        for (let axis: number = 0; axis < 3; ++axis)
          point[axis] = origins[6 * i + axis]! + t * (origins[6 * i + 3 + axis]! - origins[6 * i + axis]!);
        if (carrier >= 0) {
          if (carrier < specs.length) {
            for (let axis: number = 0; axis < 3; ++axis)
              carried[axis] = positions[3 * carrier + axis]!;
            for (let part: number = 0; part < 4; ++part)
              carried[3 + part] = rotations[4 * carrier + part]!;
          } else read(carrier, frame, t);
          face(anchor, carrier);
          rotateVectorByQuaternionRow(carried, 3, point, 0, point, 0);
          for (let axis: number = 0; axis < 3; ++axis)
            point[axis] = point[axis]! + carried[axis]!;
        }
        for (let axis: number = 0; axis < 3; ++axis) {
          const delta: number = point[axis]! - positions[anchor * 3 + axis]!;
          for (const member of members)
            positions[member * 3 + axis] = positions[member * 3 + axis]! + delta;
        }
      });
    },
    bound(frame, padding, turns, maximum): number {
      const i: number = frame - first;
      settle(i, ({ slots, carriers, origins, members }) => {
        const anchor: number = slots[i]!;
        const carrier: number = carriers[i]!;
        // Each translated curve is its original curve minus the anchor's own curve
        // plus the curve that holds the anchor, which is one point in the world and
        // turns with a carrier. The triangle inequality bounds its chord error.
        let held: number = 0;
        if (carrier >= 0) {
          const joint: boolean = carrier < specs.length;
          const turn: number = joint ? turns[carrier]! : turnOf(carrier, frame);
          const at: number = 6 * i;
          const lever: number = Math.max(hypotBinary64(origins[at]!, origins[at + 1]!, origins[at + 2]!),
            hypotBinary64(origins[at + 3]!, origins[at + 4]!, origins[at + 5]!));
          const slide: number = hypotBinary64(origins[at + 3]! - origins[at]!,
            origins[at + 4]! - origins[at + 1]!, origins[at + 5]! - origins[at + 2]!);
          held = (joint ? padding[carrier]! : 0) + turn * (turn * lever + 2 * slide) / 8;
        }
        const extra: number = padding[anchor]! + held;
        for (const member of members) {
          padding[member] = member === anchor ? held : padding[member]! + extra;
          maximum = Math.max(maximum, padding[member]!);
        }
      });
      return maximum;
    },
  };

  /** Read a joint in its carrier's frame at both ends and say whether they are one place. */
  function holds(index: number, carrier: number, frame: number): boolean {
    const at: number = frame * width + index * entrySize;
    if (carrier < 0) {
      for (let axis: number = 0; axis < 3; ++axis) {
        const place: number = values[at + axis]! / positionScale;
        ends[axis] = place;
        ends[3 + axis] = place;
      }
      return values[at] === values[at + width] &&
        values[at +
          1] === values[at +
          width +
          1] && values[at +
          2] === values[at +
          width +
          2];
    }
    // Half a stored unit on every coordinate of both places at both ends.
    let slack: number = 2 * Math.sqrt(3) / positionScale;
    for (const end of [0, 1]) {
      read(carrier, frame + end, 0);
      face(index, carrier);
      for (let axis: number = 0; axis < 3; ++axis)
        point[axis] =
          values[at +
          end * width +
          axis]! / positionScale - carried[axis]!;
      conjugateQuaternionRow(carried, 3, inverse, 0);
      rotateVectorByQuaternionRow(inverse, 0, point, 0, ends, 3 * end);
      // Half a unit on each of four components turns a unit quaternion by at most
      // twice its share of the stored length.
      const row: number = (frame + end) * width + carrier * entrySize + 3;
      slack += 2 * hypotBinary64(point[0]!, point[1]!, point[2]!) /
        hypotBinary64(values[row]!, values[row + 1]!, values[row + 2]!, values[row + 3]!);
    }
    return hypotBinary64(ends[3]! - ends[0]!, ends[4]! - ends[1]!, ends[5]! - ends[2]!) <=
      slack;
  }

  /** Read a packed entry between two frames, on a line and along the shorter arc. */
  function read(entry: number, frame: number, t: number): void {
    const from: number = frame * width + entry * entrySize;
    const to: number = t === 0 ? from : from + width;
    for (let axis: number = 0; axis < 3; ++axis)
      carried[axis] =
        (values[from +
        axis]! +
        t * (values[to +
        axis]! -
        values[from +
        axis]!)) / positionScale;
    for (let part: number = 0; part < 4; ++part)
      carried[3 +
      part] = values[from +
      3 +
      part]!;
    normalizeQuaternionRow(carried, 3);
    if (t === 0) return;
    for (let part: number = 0; part < 4; ++part)
      inverse[part] = values[to +
      3 +
      part]!;
    normalizeQuaternionRow(inverse, 0);
    slerpQuaternionRows(carried, 3, inverse, 0, t, carried, 3);
  }

  /** The angle an entry turns by from a frame to the next, radians. */
  function turnOf(entry: number, frame: number): number {
    const from: number = frame * width + entry * entrySize + 3;
    const to: number = from + width;
    let dot: number = 0;
    for (let part: number = 0; part < 4; ++part)
      dot += values[from +
      part]! * values[to +
      part]!;
    const lengths: number = hypotBinary64(values[from]!, values[from + 1]!, values[from + 2]!, values[from + 3]!) *
      hypotBinary64(values[to]!, values[to + 1]!, values[to + 2]!, values[to + 3]!);
    return 2 * acosBinary64(Math.min(1, Math.abs(dot) / lengths));
  }

  /** Turn the carrier's reading into the space the held joint is stored in. */
  function face(joint: number, carrier: number): void {
    if (Boolean(specs[joint]!.reflected) === Boolean(specs[carrier]?.reflected))
      return;
    const [x, , z, qx, qy, qz] = carried;
    carried[0] = z!;
    carried[2] = x!;
    carried[3] = -qz!;
    carried[4] = -qy!;
    carried[5] = -qx!;
  }

  /** The tree that carries a held tree in an interval, if it is held itself. */
  function under({ slots, carriers }: IGroup, i: number): IGroup | undefined {
    const carrier: number = carriers[i]!;
    if (slots[i]! < 0 || carrier < 0 || carrier >= specs.length)
      return undefined;
    return anchors.get(roots[carrier]!);
  }

  function circles(group: IGroup, i: number): boolean {
    let next: IGroup | undefined = group;
    for (let step: number = 0; step < groups.length; ++step) {
      next = next && under(next, i);
      if (next === group) return true;
    }
    return false;
  }

  /** Visit the held trees of an interval, each after the tree that carries it. */
  function settle(i: number, visit: (group: IGroup) => void): void {
    settled.clear();
    for (const group of groups) reach(group);
    function reach(group: IGroup | undefined): void {
      if (group === undefined || settled.has(group)) return;
      settled.add(group);
      reach(under(group, i));
      if (group.slots[i]! >= 0) visit(group);
    }
  }
}

/** One articulated tree with what holds it in each interval. */
interface IGroup {
  /** Joint that is held, `-1` for none and `-2` for evidence that conflicts. */
  readonly slots: Int32Array;
  /** Packed entry that carries the held joint, or `-1` for the world. */
  readonly carriers: Int32Array;
  /** The held joint in its carrier's frame at both ends of each interval, metres. */
  readonly origins: Float64Array;
  readonly members: readonly number[];
}
