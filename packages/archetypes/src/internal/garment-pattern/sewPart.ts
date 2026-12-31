import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSpan,
} from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

/**
 * Sew whole runs of two pieces that lie side by side with their outer faces the
 * same way up, so the second walks the seam backward. A run with `when` leaves the
 * seam while its condition is off.
 */
export function sewPart(params: AutoMovieArchetypeGarment.ISew): AutoMovieArchetypeGarment.IPart {
  const { id, a, b, runs, others = runs, ease, mark } = params;
  const port = (
    piece: string,
    entries: readonly AutoMovieArchetypeGarment.IRunName[],
  ): AutoMovieArchetypeGarment.IPort => ({
    spans: entries.map((entry): IAutoMovieGarmentSpan => {
      const { run, when } = runOf(entry);
      return { ...(when === undefined ? {} : { when }), panel: piece, edge: run, from: 0, to: 1 };
    }),
    runs: entries.map((entry): IAutoMovieGarmentDeclaration.IRunName => {
      const { run, when } = runOf(entry);
      return { piece, run, ...(when === undefined ? {} : { when }) };
    }),
  });
  // Callers list the second edges in correspondence order. A port follows its own chart.
  return AutoMovieArchetypeGarment.join({
    id,
    a: port(a, runs),
    b: port(b, [...others].reverse()),
    ...(ease === undefined ? {} : { ease }),
    ...(mark === undefined ? {} : { mark }),
  });
}

function runOf(entry: AutoMovieArchetypeGarment.IRunName): { readonly run: string; readonly when?: IAutoMovieGarmentDeclaration.IPresence } {
  return typeof entry === "string" ? { run: entry } : entry;
}
