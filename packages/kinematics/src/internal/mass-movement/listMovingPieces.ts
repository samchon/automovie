import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** List the pieces that place some bodies: their own ones and those of all that holds them. */
export function listMovingPieces(
  { statements }: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: Int32Array,
): readonly IAutoMovieResolvedPieces[] {
  const byBody: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (const piece of pieces) {
    const body: number = piece.body;
    const row: IAutoMovieResolvedPieces[] | undefined = byBody.get(body);
    if (row) row.push(piece);
    else byBody.set(body, [piece]);
  }
  const asked: Set<number> = new Set(bodies);
  const found: IAutoMovieResolvedPieces[] = [];
  // A set is read on while it grows, so every holder is reached.
  for (const body of asked)
    for (const one of byBody.get(body) ?? []) {
      found.push(one);
      if (one.holder < 0) continue;
      for (const frame of statements[one.holder]!.frames.slice(0, 2)) {
        let base: IAutoMovieResolvedFrame = frame;
        while (base.type === "derived" && base.of.length) base = base.of[0]!;
        if (base.type !== "derived" && base.body >= 0) asked.add(base.body);
      }
    }
  return found;
}
