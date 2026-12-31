import type { Vec } from "./Vec";
import type { Way } from "./Way";

const WAYS: Readonly<Record<Way, Vec>> = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};

/** A short facing orientation from named axes. */
export function facing(out: Way, along?: Way): { readonly out: Vec; readonly along: Vec } {
  const fallback: Way = out === "+x" || out === "-x" ? "+z" : "+x";
  return { out: WAYS[out], along: WAYS[along ?? fallback] };
}
