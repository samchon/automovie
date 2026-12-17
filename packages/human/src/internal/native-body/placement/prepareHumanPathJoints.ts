import type { IHumanPlacingTable } from "./IHumanPlacingTable";

/**
 * Read the articulated centreline of a material path in traversal order.
 *
 * A segment's origin is its proximal joint. A displaced path datum tied to
 * that joint contributes the same origin, even if expressed in the parent
 * frame. Consecutive contributions of one pivot form one centre. Unanchored
 * skin points and rigid landmarks contribute no bones. A single anchor
 * does not span a segment and therefore has no centreline.
 */
export function prepareHumanPathJoints(
  points: IHumanPlacingTable["points"],
  anchors: Readonly<Record<string, string>>,
  articulated: readonly string[],
): (path: readonly string[]) => string[] {
  const joints: Set<string> = new Set(articulated);
  const origins: Map<string, string> = new Map();
  for (const [name, point] of Object.entries(points))
    if (joints.has(point.frame) && !origins.has(point.frame) &&
        point.local.every((value: number): boolean => value === 0))
      origins.set(point.frame, name);
  return (path: readonly string[]): string[] => {
    const names: string[] = [];
    let last: string | undefined;
    for (const name of path) {
      const point: IHumanPlacingTable["points"][string] | undefined = points[name];
      if (point === undefined) throw new Error("Unknown path datum " + name);
      const direct: boolean = joints.has(point.frame) &&
        point.local.every((value: number): boolean => value === 0);
      const frame: string | undefined = direct ? point.frame : anchors[name];
      if (frame === undefined || !joints.has(frame) || frame === last) continue;
      const origin: string | undefined = direct ? name : origins.get(frame);
      if (origin === undefined)
        throw new Error("Missing joint datum for " + frame);
      names.push(origin);
      last = frame;
    }
    return names.length >= 2 ? names : [];
  };
}
