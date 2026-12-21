import type { IPlaybackJointSpec } from "./IPlaybackJointSpec";

/**
 * Choose a translation origin for each articulated tree and interval.
 *
 * A single stationary plant determines the translation left free by forward
 * kinematics. Only use an entire declared interval with identical packed
 * endpoints. A moving endpoint, a handoff or competing anchors must retain
 * their recorded evidence.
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
) {
  const trees = new Map<number, number[]>();
  const roots = new Int32Array(specs.length);
  const anchors = new Map<number, Int32Array>();
  const time = (frame: number) => frame === clock.frames - 1 && clock.duration !== undefined
    ? clock.duration : frame / clock.fps;
  for (const { index, parent } of sorted) {
    const root = parent < 0 ? index : roots[parent]!;
    roots[index] = root;
    if (parent < 0) trees.set(root, []);
    trees.get(root)!.push(index);
    for (const { start, end } of specs[index]!.plants ?? []) {
      if (end <= time(first) || start >= time(first + count - 1)) continue;
      const slots = anchors.get(root) ?? new Int32Array(count).fill(-1);
      anchors.set(root, slots);
      // Check the actual timestamps after bracketing, including a shortened last interval.
      for (let f = Math.max(first, Math.floor(start * clock.fps) - 1);
          f + 1 < first + count && time(f + 1) <= end; ++f) {
        if (time(f) < start) continue;
        const at = f * width + index * entrySize;
        const fixed = values[at] === values[at + width] &&
          values[at + 1] === values[at + width + 1] && values[at + 2] === values[at + width + 2];
        const prev = slots[f - first]!;
        slots[f - first] = fixed && (prev === -1 || prev === index) ? index : -2;
      }
    }
  }
  const groups = [...anchors].map(([root, slots]) => {
    const origins = new Float64Array(3 * count);
    for (let i = 0; i + 1 < count; ++i) {
      const anchor = slots[i]!;
      if (anchor < 0) continue;
      const at = (first + i) * width + anchor * entrySize;
      for (let axis = 0; axis < 3; ++axis)
        origins[i * 3 + axis] = values[at + axis]! / positionScale;
    }
    return { slots, origins, members: trees.get(root)! };
  });
  return {
    place(frame: number, positions: Float64Array): void {
      for (const { slots, origins, members } of groups) {
        const anchor = slots[frame - first]!;
        if (anchor < 0) continue;
        const at = (frame - first) * 3;
        for (let axis = 0; axis < 3; ++axis) {
          const delta = origins[at + axis]! - positions[anchor * 3 + axis]!;
          for (const member of members) positions[member * 3 + axis]! += delta;
        }
      }
    },
    bound(frame: number, padding: Float64Array, maximum: number): number {
      for (const { slots, members } of groups) {
        const anchor = slots[frame - first]!;
        if (anchor < 0) continue;
        // Each translated curve is its original curve minus the anchor curve
        // plus a constant. The triangle inequality bounds its chord error.
        const extra = padding[anchor]!;
        for (const member of members) {
          padding[member] = member === anchor ? 0 : padding[member]! + extra;
          maximum = Math.max(maximum, padding[member]!);
        }
      }
      return maximum;
    },
  };
}
