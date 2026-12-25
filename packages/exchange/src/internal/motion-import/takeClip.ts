import type {
  IAutoMovieClip,
  IAutoMovieMotionImport,
} from "@automovie/interface";

/**
 * Copy one take of a file.
 *
 * @param findings Gets told when the file has no such take. A clip that moves nothing
 *   stands for it, so a body that is fitted to it rests.
 */
export function takeClip(
  takes: readonly IAutoMovieClip[],
  id: string,
  findings: IAutoMovieMotionImport.IFinding[],
): IAutoMovieClip {
  const found: IAutoMovieClip | undefined = takes.find(
    (take: IAutoMovieClip): boolean => take.id === id,
  );
  if (found !== undefined) return structuredClone(found);
  findings.push({
    path: "take",
    reason: `The file has no take ${JSON.stringify(id)}. ${takes.length === 0 ? "It has none at all" : `Its takes are ${takes.map((take) => take.id).join(", ")}`}, so nothing moves.`,
  });
  return { id, name: null, duration: 0, loop: "none", tracks: [] };
}
