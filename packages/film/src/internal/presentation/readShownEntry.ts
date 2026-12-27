import type {
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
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
  const shown: IAutoMovieFilmLayer | undefined = layersOf(
    frame.value.picture,
  ).find((layer: IAutoMovieFilmLayer): boolean => layer.entryId === entryId);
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

/** The plays of a picture. A gap has none. */
function layersOf(
  picture: IAutoMovieProductionReader.IFrame["picture"],
): readonly IAutoMovieFilmLayer[] {
  switch (picture.type) {
    case "play":
      return [picture];
    case "blend":
      return [picture.outgoing, picture.incoming];
    case "stack":
      return picture.layers.map(
        ({ layer }: IAutoMovieFilmStack.IShare): IAutoMovieFilmLayer => layer,
      );
    case "gap":
      return [];
  }
}
