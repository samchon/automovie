import { placementNodePrefix } from "./placementNodePrefix";

/** Resolve a local node beneath its placement in the same namespace used by animation channels. */
export function placementChildNode(placement: string, child: string): string {
  return placementNodePrefix(placement) + child;
}
