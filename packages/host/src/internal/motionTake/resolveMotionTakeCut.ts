import {
  AutoMovieCoreEditorial,
  AutoMovieCoreMotionTake,
  AutoMovieCorePlayback,
} from "@automovie/core";
import type {
  IAutoMovieConstraintError,
  IAutoMovieCut,
  IAutoMovieMotionTakeAnchor,
  IAutoMoviePreparePlaybackTimeline,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import type { IMotionTakeSelection } from "./IMotionTakeSelection";
import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/**
 * Admit the registered edit and resolve one exact occurrence through the
 * editorial owner.
 *
 * @param source The take source's edit and authored shots.
 * @param selection The saved anchor or the selected output time.
 * @returns The cut sequence, its prepared timeline and the resolved anchor.
 */
export function resolveMotionTakeCut(
  { edit, shots }: Pick<IAutoMovieHostMotionTakeSource, "edit" | "shots">,
  selection: IMotionTakeSelection,
): IAutoMovieResult<IResolvedMotionTakeCut, IAutoMovieConstraintError, AutoMovieHostMotionTake.ICutTimeline | null> {
  const cut: IAutoMovieCut = AutoMovieCoreEditorial.cutSequence(edit, [
    ...shots,
  ]);
  if (!cut.success) return cut;
  const { sequence }: IAutoMovieCut.IData = cut.value;
  const prepared: IAutoMoviePreparePlaybackTimeline.IResult = AutoMovieCorePlayback.preparePlaybackTimeline(
    sequence,
    shots,
  );
  const value: AutoMovieHostMotionTake.ICutTimeline = {
    sequence,
    shots,
    prepared,
  };
  const anchored: IAutoMovieResult<IAutoMovieMotionTakeAnchor, IAutoMovieConstraintError, null> =
    AutoMovieCoreMotionTake.resolveMotionTakeAnchor(
      sequence,
      prepared,
      selection,
    );
  const warnings: readonly IAutoMovieConstraintError[] = [
    ...(cut.warnings ?? []),
    ...(anchored.warnings ?? []),
  ];
  return anchored.success
    ? {
        success: true,
        value: { ...value, anchor: anchored.value },
        ...(warnings.length !== 0 ? { warnings } : {}),
      }
    : { ...anchored, value, ...(warnings.length !== 0 ? { warnings } : {}) };
}
