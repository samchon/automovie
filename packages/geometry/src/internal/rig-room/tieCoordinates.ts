import type { RigTie } from "./RigTie";
import { coordinatesOf } from "./coordinatesOf";

/** List the coordinates that a tie reads, for its slack and for its conditions, each once. */
export function tieCoordinates(tie: RigTie): readonly number[] {
  const own: readonly number[] = tie.type === "sum"
    ? coordinatesOf(tie)
    : tie.type === "swing"
      ? [tie.follower, tie.ball, tie.ball + 1]
      : [tie.follower, tie.leader];
  return [...new Set([...own, ...(tie.while ?? []).map(({ coordinate }) => coordinate)])];
}
