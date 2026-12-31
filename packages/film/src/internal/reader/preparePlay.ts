import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { gather } from "../diagnostics/gather";
import type { IEdit } from "../edit-clock/IEdit";
import type { ISpan } from "../edit-clock/ISpan";
import type { IStages } from "../staged/IStages";
import type { IShotReader } from "./IShotReader";
import type { ITextureUses } from "./ITextureUses";
import { filmInterval } from "./filmInterval";
import { gridSamples } from "./gridSamples";
import { prepareShot } from "./prepareShot";
import type { resolveShotScreenLayers } from "./resolveShotScreenLayers";
import type { shareFontFindings } from "./shareFontFindings";

export function preparePlay(
  request: IAutoMovieCompilerRequest,
  stages: IStages,
  queries: ReturnType<typeof filmQueries>,
  binding: IBinding,
  edit: IEdit,
  span: ISpan,
  check?: IAutoMovieCompilerFilm.ICheck,
  knownShots?: ReadonlyMap<string, resolveShotScreenLayers.IShotDeclaration>,
  admitFonts?: ReturnType<typeof shareFontFindings>,
  textures?: ITextureUses,
): IFilmResult<IShotReader, IShotReader | null> {
  const found: IFindings = { errors: [], warnings: [] };
  const samples: number[] = [];
  if (binding.shot.clearance.type === "push") {
    // A check may sample a different grid. The camera still moves on the
    // production grid, starting with the play's own opening pose.
    const grid: ReturnType<typeof gridSamples> = gridSamples(
      { rate: edit.display.rate, origin: 0 },
      [span.entry.activeStart, span.entry.activeEnd],
      { edit, span },
    );
    for (const sample of gather(found, grid) ??
      [])
      samples.push(sample.filmSecond);
  }
  return conclude<IShotReader | null>(
    gather(
      found,
      prepareShot(
        request,
        stages,
        queries,
        binding,
        samples,
        filmInterval(span),
        !check,
        !check,
        span,
        knownShots,
        admitFonts,
        textures,
      ),
    ),
    found,
  );
}
