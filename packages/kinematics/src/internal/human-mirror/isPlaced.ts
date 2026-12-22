import { isFrameTarget } from "./isFrameTarget";
import { isRecord } from "./isRecord";

/**
 * Whether a frame stays where it is in the mirror image: a place of the world,
 * of a prop or of another performer, or a frame built on one.
 */
export function isPlaced(target: unknown, performer: string): boolean {
  if (!isRecord(target)) return false;
  if (!isFrameTarget(target)) return target.kind !== "self" &&
    (target.kind !== "point" || target.frame === "world") &&
    (target.kind !== "person" || target.subject !== performer);
  switch (target.type) {
    case "root":
    case "site":
    case "link":
    case "segment":
    case "place":
      return target.entity !== undefined && target.entity !== performer;
    case "offset":
    case "extended":
    case "proportional":
    case "surfacePatch":
    case "kept":
    case "within":
    case "ring":
    case "scattered":
    case "mirror":
    case "turn":
      return isPlaced(target.of, performer);
    case "between":
      return isPlaced(target.a, performer) && isPlaced(target.b, performer);
    case "aimed":
      return isPlaced(target.at, performer);
    default:
      return true;
  }
}
