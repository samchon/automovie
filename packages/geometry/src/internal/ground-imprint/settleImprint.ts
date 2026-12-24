import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import type { IImprintColumn } from "./IImprintColumn";

/**
 * Sumner, O'Brien and Hodgins, Animating Sand, Mud, and Snow (1999),
 * §3.2, Fig. 6 and Eqs. 1–2. Four-way contours divide material equally
 * among nearer neighbours. Here compression denotes the retained fraction.
 */
export function settleImprint(
  stamp: IGroundImprintStamp,
  spacing: number,
  compression: number,
  limit: number,
  column: (x: number, z: number) => IImprintColumn,
): boolean {
  const { left, right, near, far } = stamp.bounds;
  const x0: number = Math.round(left / spacing);
  const x1: number = Math.round(right / spacing);
  const z0: number = Math.round(near / spacing);
  const z1: number = Math.round(far / spacing);
  if ((x1 - x0 - 1) * (z1 - z0 - 1) > 0xffffffff) return false;
  const displaced = new Map<IImprintColumn, number>();
  const changed = new Set<IImprintColumn>();
  function neighbours({ x, z }: IImprintColumn): IImprintColumn[] {
    return [
      column(x - 1, z),
      column(x + 1, z),
      column(x, z - 1),
      column(x, z + 1),
    ];
  }
  for (let x: number = x0 + 1; x < x1; ++x)
    for (let z: number = z0 + 1; z < z1; ++z) {
      const depth: number = stamp.read(x * spacing, z * spacing);
      if (depth <= 0) continue;
      const node = column(x, z);
      if (node.height <= -depth) continue;
      displaced.set(node, (node.height + depth) * (1 - compression));
      node.height = -depth;
      changed.add(node);
    }

  if (compression < 1) {
    // Breadth-first distances from the outside give a reverse order for
    // routing material. Interior transfers carry the full upstream share.
    const distance = new Map<IImprintColumn, number>();
    const order: IImprintColumn[] = [];
    for (const node of changed) if (
      neighbours(node).some((next) => !changed.has(next))
    ) {
      distance.set(node, 1);
      order.push(node);
    }
    for (const node of order) for (const next of neighbours(node))
      if (changed.has(next) && !distance.has(next)) {
        distance.set(next, distance.get(node)! + 1);
        order.push(next);
      }
    for (const node of order.reverse()) {
      const lower = neighbours(node).filter(
        (next) => (distance.get(next) ?? 0) < distance.get(node)!,
      );
      const share: number = displaced.get(node)! / lower.length;
      for (const next of lower) {
        if (distance.has(next))
          displaced.set(next, displaced.get(next)! + share);
        else {
          next.height += share;
          changed.add(next);
        }
      }
    }
  }

  // A bilinear cell has slope <= sqrt(2) times its largest edge slope.
  // On every steep edge exchange half the difference divided by the
  // lattice degree. Each pass is a convex average, conserves the sum and
  // decreases squared height by at least limit²/8 until no edge is steep.
  let active: Set<IImprintColumn> = changed;
  while (active.size) {
    const changes = new Map<IImprintColumn, number>();
    for (const node of active) {
      // Own height redistribution sum can overflow binary64.
      if (
        Math.abs(node.height) === Infinity ||
        !Number.isSafeInteger(node.x) ||
        !Number.isSafeInteger(node.z)
      )
        return false;
      if (limit === Infinity) continue;
      for (const next of neighbours(node)) {
        if (active.has(next) && (next.x < node.x || next.z < node.z)) continue;
        const difference: number = node.height - next.height;
        if (Math.abs(difference) <= limit) continue;
        const transfer: number = difference / 8;
        changes.set(node, (changes.get(node) ?? 0) - transfer);
        changes.set(next, (changes.get(next) ?? 0) + transfer);
      }
    }
    if (!changes.size) break;
    active = new Set();
    for (const [node, delta] of changes) {
      const height: number = node.height + delta;
      if (height === node.height) {
        if (delta !== 0) return false;
        continue;
      }
      node.height = height;
      active.add(node);
      changed.add(node);
    }
    if (!active.size) return false;
  }
  for (const node of changed) node.history.push([stamp.time, node.height]);
  return true;
}
