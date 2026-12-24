import type {
  IAutoMovieCompilerFinding,
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/** Read the exact retained layer, including a saved outgoing cut limit. */
export function replayMotionTake(
  cut: IResolvedMotionTakeCut,
): IAutoMovieResult<AutoMovieHostMotionTake.IReplay, IAutoMovieCompilerFinding, null> {
  const frame: ReturnType<IAutoMovieProductionReader["present"]> =
    cut.production.present(
      cut.anchor.outputSeconds,
      cut.anchor.side === "before" ? "left" : "right",
    );
  if (!frame.success) return frame;
  const { picture }: IAutoMovieProductionReader.IFrame = frame.value;
  const layer: IAutoMovieFilmLayer | undefined =
    picture.type === "blend"
      ? [picture.outgoing, picture.incoming].find(
          (entry: IAutoMovieFilmLayer): boolean => entry.entryId === cut.occurrence.entryId,
        )
      : picture.type === "stack"
        ? picture.layers.find(
            ({ layer: entry }: IAutoMovieFilmStack.IShare): boolean =>
              entry.entryId === cut.occurrence.entryId,
          )?.layer
        : picture.type === "play" ? picture : undefined;
  if (layer?.entryId !== cut.occurrence.entryId)
    throw new Error("The admitted take occurrence is absent from its retained frame.");
  return {
    ...frame,
    value: {
      production: cut.production,
      sample: layer.view.performance,
      staged: layer.view.staged ?? null,
    },
  };
}
