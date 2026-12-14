import {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationChunk,
  IAutoMovieFormationDesign,
} from "@automovie/interface";

/**
 * Whether a compiled formation is the one compact runtime its design asks for:
 * the designed count, split between anonymous slots and heroes, and chunks
 * indexed in order that tile `[0, count)` without gaps.
 */
export function compactFormationPasses(
  design: IAutoMovieFormationDesign,
  formation: IAutoMovieCompiledFormation,
): boolean {
  if (
    formation.count !== design.count ||
    formation.anonymousCount + formation.heroes.length !== design.count
  )
    return false;
  let start: number = 0;
  for (let index: number = 0; index < formation.chunks.length; ++index) {
    const chunk: IAutoMovieFormationChunk = formation.chunks[index]!;
    if (chunk.index !== index || chunk.start !== start || chunk.count <= 0)
      return false;
    start += chunk.count;
  }
  return start === design.count;
}
