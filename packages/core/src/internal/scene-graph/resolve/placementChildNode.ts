import { placementNodePrefix } from "./placementNodePrefix";

/**
 * Join a placement ID and a local child ID into the scene node name used by
 * scene lowering and animation.
 */
export function placementChildNode(placement: string, child: string): string {
  return `${placementNodePrefix(placement)}${child}`;
}
