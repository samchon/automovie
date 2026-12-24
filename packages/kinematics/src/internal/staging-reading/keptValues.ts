import type {
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
} from "@automovie/interface";

import type { ResolvedAtom } from "./ResolvedAtom";

/** List what a statement keeps from another moment, in the order of its fields. */
export function keptValues(
  atoms: readonly ResolvedAtom[],
): readonly IAutoMovieResolvedReads.IValue[] {
  return atoms.flatMap((atom): readonly IAutoMovieResolvedReads.IValue[] => {
    if (atom.type === "moment" && atom.owner["type"] === "kept")
      return [{ moment: atom.moment, of: { type: "direction", direction: atom.path[atom.path.length - 2] as keyof IAutoMovieDirections } }];
    if (atom.type !== "frame") return [];
    return Array.from(new Set(heldMoments(atom.frame)), (moment: number) => ({ moment, of: { type: "frame", frame: atom.index } }));
  });
}

/** Moments at which a frame, or one from which it is made, stays where it was. */
function heldMoments(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return [];
  return [
    ...(frame.rule.type === "held" ? [frame.moment] : []),
    ...frame.of.flatMap(heldMoments),
  ];
}
