import type {
  IAutoMovieCompilerFinding,
  IAutoMovieFilmLayer,
  IAutoMovieFilmStack,
  IAutoMovieProductionReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/**
 * Read the exact retained layer, including a saved outgoing cut limit. Where the
 * frame at that instant shows another play, the selected play is read alone.
 */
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
  const shown: IAutoMovieFilmLayer | undefined =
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
  const alone: ReturnType<IAutoMovieProductionReader["layer"]> | null =
    shown?.entryId === cut.occurrence.entryId
      ? null
      : cut.production.layer(cut.occurrence.entryId, cut.anchor.outputSeconds);
  if (alone !== null && !alone.success) return alone;
  const layer: IAutoMovieFilmLayer = alone === null ? shown! : alone.value;
  const staging: ReturnType<IAutoMovieProductionReader["staging"]> =
    cut.production.staging(cut.occurrence.entryId);
  if (!staging.success) return staging;
  const warnings: IAutoMovieCompilerFinding[] = [
    ...(frame.warnings ?? []),
    ...(alone?.warnings ?? []),
    ...(staging.warnings ?? []),
  ];
  return {
    success: true,
    ...(warnings.length !== 0 ? { warnings } : {}),
    value: {
      production: cut.production,
      anchor: cut.anchor,
      entryId: cut.occurrence.entryId,
      motion: staging.value.motion.digest,
      staged: layer.view.staged,
    },
  };
}
