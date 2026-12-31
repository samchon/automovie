import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmView,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFilmFinding } from "../diagnostics/IFilmFinding";

/** Read a play from the picture that shows it, or alone. */
export function readShownEntry(
  { production, entryId, second, side }: AutoMovieFilmPresentation.IEntryProps,
): IFilmResult<IAutoMovieFilmView.IStaged> {
  const frame: ReturnType<IAutoMovieProductionReader["present"]> =
    production.present(second, side);
  if (!frame.success) return frame;
  const shown: IAutoMovieFilmLayer | undefined = findShownLayer(
    frame.value.picture,
    entryId,
  );
  if (shown !== undefined)
    return {
      success: true,
      value: shown.view.staged,
      ...(frame.warnings === undefined || frame.warnings.length === 0
        ? {}
        : { warnings: frame.warnings }),
    };
  const alone: ReturnType<IAutoMovieProductionReader["layerStaged"]> =
    production.layerStaged(entryId, second);
  const warnings: readonly IFilmFinding[] = [
    ...(frame.warnings ?? []),
    ...(alone.warnings ?? []),
  ];
  return warnings.length === 0 ? alone : { ...alone, warnings };
}

/** Find a play in the shown picture without allocating temporary layer arrays. */
function findShownLayer(
  picture: IAutoMovieProductionReader.IFrame["picture"],
  entryId: string,
): IAutoMovieFilmLayer | undefined {
  switch (picture.type) {
    case "play":
      return picture.entryId === entryId ? picture : undefined;
    case "blend":
      if (picture.outgoing.entryId === entryId) return picture.outgoing;
      return picture.incoming.entryId === entryId ? picture.incoming : undefined;
    case "stack":
      for (const { layer } of picture.layers)
        if (layer.entryId === entryId) return layer;
      return undefined;
    case "gap":
      return undefined;
  }
}
