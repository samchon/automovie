import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * List the bodies of each common mass on which a frame hangs in the played
 * movement at its own second. One that is read at another second, or where a base
 * has it, hangs on none.
 */
export function massesOfFrame(
  frame: IAutoMovieResolvedFrame,
): readonly Int32Array[] {
  if (frame.type !== "derived") return [];
  const { rule, of, bodies } = frame;
  if (
    rule.type === "held" ||
    rule.type === "delayed" ||
    rule.type === "base"
  )
    return [];
  return [
    ...(rule.type === "mass" ? [bodies] : []),
    ...of.flatMap(massesOfFrame),
  ];
}
